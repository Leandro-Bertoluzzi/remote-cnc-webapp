import config from "@/config";
import { ApiClient, ApiRequestOptions, TokenProvider } from "@/domain/ports/apiClient";

function appendToken(relativeUrl: string, token: string): string {
    return `${relativeUrl}${relativeUrl.includes("?") ? "&" : "?"}token=${token}`;
}

function buildHeaders(json = false, extraHeaders?: HeadersInit): HeadersInit | undefined {
    const baseHeaders: HeadersInit = {
        Accept: "application/json",
    };

    if (json) {
        Object.assign(baseHeaders, {
            "Content-Type": "application/json",
        });
    }

    if (!extraHeaders) {
        return baseHeaders;
    }

    return {
        ...baseHeaders,
        ...(extraHeaders instanceof Headers
            ? Object.fromEntries(extraHeaders.entries())
            : extraHeaders),
    };
}

async function parseError(response: Response): Promise<Error> {
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
        return Error(`${response.status} ${response.statusText}`);
    }

    const res = await response.json();
    if (!res.detail) {
        return Error(`${response.status} ${response.statusText}`);
    }

    if (Array.isArray(res.detail)) {
        let detail = "";
        res.detail.forEach((item: { msg: string }) => {
            detail += `${item.msg}\n`;
        });
        return Error(`${response.status} ${response.statusText}: ${detail}`);
    }

    return Error(`${response.status} ${response.statusText}: ${res.detail}`);
}

export function createApiClient(tokenProvider: TokenProvider): ApiClient {
    return {
        async request(relativeUrl: string, method: string, options: ApiRequestOptions = {}) {
            const apiUrl = `${config.API_URL}/${appendToken(relativeUrl, tokenProvider.getToken())}`;

            let response: Response;

            try {
                response = await fetch(apiUrl, {
                    method,
                    headers: buildHeaders(options.json, options.headers),
                    body: options.json
                        ? JSON.stringify(options.body)
                        : (options.body as BodyInit | null | undefined),
                });
            } catch (error) {
                console.error("Error connecting to API:", error);
                throw Error("Falló la conexión con la API");
            }

            if (!response.ok) {
                throw await parseError(response);
            }

            const text = await response.text();
            return text ? JSON.parse(text) : null;
        },

        stream(channel: string): EventSource {
            const relativeUrl = `monitor/stream/${channel}`;
            const apiUrl = `${config.API_URL}/${appendToken(relativeUrl, tokenProvider.getToken())}`;

            return new EventSource(apiUrl);
        },
    };
}
