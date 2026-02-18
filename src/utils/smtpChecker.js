// SMTP checker - connects to mail server and verifies mailbox exists using RCPT TO command

import net from 'net';

function parseSMTPResponse(response) {
  if (!response || typeof response !== 'string') {
    return null;
  }

  const match = response.match(/^(\d{3})/);
  if (match) {
    return parseInt(match[1], 10);
  }

  return null;
}

function readSMTPResponse(socket) {
  return new Promise((resolve, reject) => {
    let buffer = '';
    let resolved = false;

    const cleanup = () => {
      if (!resolved) {
        resolved = true;
        socket.removeListener('data', onData);
        socket.removeListener('error', onError);
      }
    };

    const onData = (data) => {
      if (resolved) return;

      buffer += data.toString();
      const lines = buffer.split('\r\n');

      // Standard SMTP response: the last line starts with a 3-digit code followed by a space.
      // Intermediate lines in a multi-line response start with a 3-digit code followed by a hyphen.
      if (lines.length > 1) {
        // Look for the last non-empty line
        let lastLineIndex = lines.length - 1;
        while (lastLineIndex >= 0 && lines[lastLineIndex].trim() === '') {
          lastLineIndex--;
        }

        if (lastLineIndex >= 0) {
          const lastLine = lines[lastLineIndex];
          if (/^\d{3} /.test(lastLine)) {
            cleanup();
            clearTimeout(timeoutId);
            resolve(buffer.trim());
            return;
          }
        }
      }
    };

    const onError = (error) => {
      if (resolved) return;
      cleanup();
      clearTimeout(timeoutId);
      reject(error);
    };

    socket.on('data', onData);
    socket.on('error', onError);

    const timeoutId = setTimeout(() => {
      if (!resolved) {
        cleanup();
        reject(new Error('SMTP response timeout'));
      }
    }, 5000);
  });
}

async function sendSMTPCommand(socket, command) {
  return new Promise((resolve, reject) => {
    socket.write(command + '\r\n', (error) => {
      if (error) {
        reject(error);
        return;
      }

      readSMTPResponse(socket)
        .then((response) => {
          const code = parseSMTPResponse(response);
          resolve({ code, message: response });
        })
        .catch(reject);
    });
  });
}

export async function checkSMTP(mxRecord, email, timeout = 10000) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let resolved = false;

    socket.setTimeout(timeout);

    const cleanup = () => {
      if (!resolved) {
        resolved = true;
        socket.destroy();
      }
    };

    socket.on('timeout', () => {
      cleanup();
      resolve({
        valid: false,
        code: null,
        subresult: 'connection_timeout',
        error: 'SMTP connection timeout'
      });
    });

    socket.on('error', (error) => {
      cleanup();
      resolve({
        valid: false,
        code: null,
        subresult: 'connection_error',
        error: error.message || 'SMTP connection error'
      });
    });

    socket.connect(25, mxRecord, async () => {
      try {
        const greeting = await readSMTPResponse(socket);
        const greetingCode = parseSMTPResponse(greeting);

        if (greetingCode !== 220) {
          cleanup();
          resolve({
            valid: false,
            code: greetingCode,
            subresult: 'invalid_greeting',
            error: `Unexpected greeting code: ${greetingCode}`
          });
          return;
        }

        const ehloResponse = await sendSMTPCommand(socket, 'EHLO localhost');
        if (ehloResponse.code !== 250) {
          cleanup();
          resolve({
            valid: false,
            code: ehloResponse.code,
            subresult: 'ehlo_failed',
            error: `EHLO failed with code: ${ehloResponse.code}`
          });
          return;
        }

        const mailFromResponse = await sendSMTPCommand(
          socket,
          `MAIL FROM:<test@example.com>`
        );
        if (mailFromResponse.code !== 250) {
          cleanup();
          resolve({
            valid: false,
            code: mailFromResponse.code,
            subresult: 'mail_from_failed',
            error: `MAIL FROM failed with code: ${mailFromResponse.code}`
          });
          return;
        }

        const rcptToResponse = await sendSMTPCommand(
          socket,
          `RCPT TO:<${email}>`
        );

        cleanup();

        const code = rcptToResponse.code;

        if (code === 250 || code === 251) {
          resolve({
            valid: true,
            code,
            subresult: 'mailbox_exists',
            error: null
          });
        } else if (code === 550) {
          resolve({
            valid: false,
            code,
            subresult: 'mailbox_does_not_exist',
            error: null
          });
        } else if (code === 450) {
          resolve({
            valid: false,
            code,
            subresult: 'greylisted',
            error: 'Mailbox temporarily unavailable (greylisted)'
          });
        } else {
          resolve({
            valid: false,
            code,
            subresult: 'unknown_error',
            error: `Unexpected SMTP response code: ${code}`
          });
        }
      } catch (error) {
        cleanup();
        resolve({
          valid: false,
          code: null,
          subresult: 'smtp_error',
          error: error.message || 'SMTP protocol error'
        });
      }
    });
  });
}
