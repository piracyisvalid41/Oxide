const productionOrigin = "https://piracyisvalid41.github.io";

export function isAllowedOrigin(request: Request): boolean {
    const origin = request.headers.get("origin");
    return !origin
        || origin === productionOrigin
        || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

export function jsonResponse(request: Request, body: unknown, status = 200): Response {
    const origin = request.headers.get("origin");
    const allowed = isAllowedOrigin(request);
    return new Response(JSON.stringify(body), {
        status,
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            "Vary": "Origin",
            ...(allowed && origin ? { "Access-Control-Allow-Origin": origin } : {}),
            "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
            "Access-Control-Allow-Methods": "OPTIONS, POST"
        }
    });
}

export function handlePreflight(request: Request): Response | null {
    if (request.method !== "OPTIONS") {
        return null;
    }
    if (!isAllowedOrigin(request)) {
        return jsonResponse(request, { error: "Origin is not allowed." }, 403);
    }
    const origin = request.headers.get("origin");
    return new Response(null, {
        status: 204,
        headers: {
            ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
            "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
            "Access-Control-Allow-Methods": "OPTIONS, POST",
            "Vary": "Origin"
        }
    });
}
