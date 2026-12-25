/** Module download failures differ across Chrome, Firefox, Safari and Vite. */
export function isModuleLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return error.name === 'ChunkLoadError' ||
    /dynamically imported module|importing a module script failed|failed to load module script|unable to preload css|loading chunk .+ failed/i.test(error.message);
}

/** A tab can still reference a lazy chunk removed by a newer deployment. */
export function shouldRetryModuleLoad(
  error: unknown,
  navigation: NavigationTimingType | undefined,
  { onLine, userActivation }: Pick<Navigator, 'onLine' | 'userActivation'>,
): boolean {
  // Don't interrupt work or reload again if the same file is still missing.
  if (navigation !== 'navigate' || !onLine || userActivation?.hasBeenActive !== false) return false;
  // Vite also emits preloadError when the module itself throws during evaluation.
  return error instanceof TypeError && isModuleLoadError(error);
}
