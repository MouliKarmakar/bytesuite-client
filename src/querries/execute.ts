import axios from "axios";
import { API_BASE_URL, ENDPOINTS } from "./endpoints";

export interface ExecutePayload {
  language: string;
  code: string;
}

export interface ExecuteResponse {
  stdout?: string;
  stderr?: string;
  exitCode?: number | null;
  timedOut?: boolean;
  stage?: "compile" | "run";
  error?: {
    message: string;
  };
}

/**
 * Executes non-JS/TS code on the ByteSuite backend runner.
 */
export async function executeCodeApi(
  payload: ExecutePayload,
): Promise<ExecuteResponse> {
  if (!API_BASE_URL) {
    return {
      error: {
        message: `[${payload.language}] needs the backend runner (NEXT_PUBLIC_API_URL not configured). JavaScript runs locally in the browser.`,
      },
    };
  }

  try {
    const { data } = await axios.post<ExecuteResponse>(
      `${API_BASE_URL}${ENDPOINTS.EXECUTE}`,
      payload,
    );
    return data;
  } catch (err) {
    if (axios.isAxiosError<ExecuteResponse>(err) && err.response?.data?.error) {
      return err.response.data;
    }
    return {
      error: {
        message: `[${payload.language}] failed to reach the backend runner. Is the server running?`,
      },
    };
  }
}
