import { toast } from '@/components/ui/toaster';

/** Runs an action, reports the outcome as a toast and says whether it worked. */
export async function attempt(action: () => unknown, success: string, failure: string) {
  try {
    await action();
  } catch (error: any) {
    toast.error(failure, error?.message ?? String(error));
    return false;
  }
  if (success) toast.success(success);
  return true;
}
