export const staticFile = (path: string): string => {
  return "/" + path.replace(/^\/+/, "");
};

export const delayRender = (_label?: string): number => 0;
export const continueRender = (_handle: number): void => {};
