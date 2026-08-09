/**
 * Shared server-action result contract (blueprint Section 11.2).
 *
 * Every server action returns this shape so `useActionState` consumers can
 * render field-level errors, form-level errors, and success messages uniformly.
 */
export type ActionState<Field extends string = string> = {
  status: 'idle' | 'success' | 'error'
  message?: string
  fieldErrors?: Partial<Record<Field, readonly string[]>>
  formError?: string
}

/** Starting value for `useActionState`. */
export const idleActionState: ActionState = { status: 'idle' }

/** Build an error state carrying Zod's flattened field errors. */
export function fieldErrorState<Field extends string>(
  fieldErrors: Partial<Record<Field, readonly string[]>>,
  message = 'Please correct the highlighted fields.'
): ActionState<Field> {
  return { status: 'error', fieldErrors, formError: message }
}

/** Build an error state for failures that aren't tied to a single field. */
export function formErrorState<Field extends string = string>(
  formError: string
): ActionState<Field> {
  return { status: 'error', formError }
}

/** Build a success state. */
export function successState<Field extends string = string>(
  message: string
): ActionState<Field> {
  return { status: 'success', message }
}
