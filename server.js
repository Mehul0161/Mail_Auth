import http from 'http';
import { URL } from 'url';
import { verifyEmail } from './src/verifyEmail.js';

const port = 3000;

const server = http.createServer(async (req, res) => {
    // Set CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'application/json');

    const parsedUrl = new URL(req.url, `http://${req.headers.host}`);

    if (parsedUrl.pathname === '/verify') {
        const email = parsedUrl.searchParams.get('email');

        if (!email) {
            res.statusCode = 400;
            return res.end(JSON.stringify({ error: "Email is required. Example: /verify?email=test@example.com" }));
        }

        try {
            const result = await verifyEmail(email);
            res.statusCode = 200;
            res.end(JSON.stringify(result));
        } catch (error) {
            res.statusCode = 500;
            res.end(JSON.stringify({ error: error.message }));
        }
    } else {
        res.statusCode = 404;
        res.end(JSON.stringify({ error: "Not found. Use /verify?email=..." }));
    }
});

server.listen(port, () => {
    console.log(`Local testing server running at http://localhost:${port}/verify`);
});
