export type ActionResult = {
  error?: string;
  message?: string;
};

class ActionError extends Error {}

/** Stops an action, rolling back an open transaction, with a message for the user. */
export function failAction(message: string): never {
  throw new ActionError(message);
}

/**
 * Reports the outcome to the caller instead of redirecting back to the page.
 * A redirect would make the browser scroll to the top on every change.
 */
export async function runAction(
  action: () => Promise<string | void>,
): Promise<ActionResult> {
  try {
    const message = await action();
    return message ? { message } : {};
  } catch (error) {
    if (error instanceof ActionError) {
      return { error: error.message };
    }

    throw error;
  }
}
