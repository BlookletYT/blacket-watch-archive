import { localStorage } from "@functions/core/localStorage";
import { InternalServerError } from "@blacket/types";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export class ApiError extends Error {
    status: number;
    data: any;

    constructor(status: number, data: any) {
        super(data?.message ?? InternalServerError.DEFAULT);

        this.name = "ApiError";
        this.status = status;
        this.data = data;
    }
}

interface RequestOptions {
    body?: object;
    query?: object;
}

// builds a url from a template encoding every value that goes into it
export const path = (parts: TemplateStringsArray, ...values: unknown[]) => parts.reduce((url, part, index) => {
    const value = values[index - 1];

    return url + encodeURIComponent(typeof value === "object" ? JSON.stringify(value) : String(value)) + part;
});

export async function request<T>(method: Method, url: string, options: RequestOptions = {}): Promise<T> {
    const query = new URLSearchParams();

    for (const [key, value] of Object.entries(options.query ?? {})) {
        if (value !== undefined && value !== null) query.set(key, String(value));
    }

    const search = query.toString();
    const token = localStorage.get("token");

    const response = await window.fetch(search ? `${url}?${search}` : url, {
        method,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: token } : {})
        },
        body: JSON.stringify(options.body)
    });

    let data;

    try {
        data = await response.json();
    } catch {
        data = null;
    }

    if (!response.ok && data?.message === "Internal server error") data.message = InternalServerError.DEFAULT;

    if (!response.ok) throw new ApiError(response.status, data);

    return data;
}
