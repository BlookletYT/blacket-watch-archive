import { ApiError } from "@api/index";

import { InternalServerError } from "@blacket/types";

export const getErrorMessage = (error: unknown): string => (error as ApiError | null)?.data?.message || InternalServerError.DEFAULT;
