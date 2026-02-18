import { verifyEmail } from './src/verifyEmail.js';

/**
 * AWS Lambda Handler for Email Verification
 * Supports both API Gateway Query Parameters and direct JSON payloads
 */
export const handler = async (event) => {
    console.log('Received event:', JSON.stringify(event, null, 2));

    // Support both API Gateway Query Strings and direct JSON payloads
    let email = event.queryStringParameters?.email || event.pathParameters?.email || event.email;

    if (!email && event.body) {
        try {
            const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
            email = body.email;
        } catch (e) {
            console.error('JSON Parse Error:', e);
        }
    }

    if (!email) {
        return {
            statusCode: 400,
            headers: {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*"
            },
            body: JSON.stringify({
                error: "Missing 'email' parameter. Try appending ?email=user@example.com to the URL"
            })
        };
    }

    try {
        const result = await verifyEmail(email);

        // Return structured response
        return {
            statusCode: 200,
            headers: {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
            },
            body: JSON.stringify(result)
        };
    } catch (error) {
        console.error('Lambda Error:', error);
        return {
            statusCode: 500,
            headers: {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*"
            },
            body: JSON.stringify({
                error: "Internal Server Error",
                message: error.message
            })
        };
    }
};
