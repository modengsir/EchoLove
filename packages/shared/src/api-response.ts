export interface ApiResponse<T> {
  code: number;
  msg: string;
  data: T;
}

export function ok<T>(data: T, msg = "ok"): ApiResponse<T> {
  return {
    code: 0,
    msg,
    data
  };
}
