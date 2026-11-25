"use client";

import { useFormStatus } from "react-dom";
import { Button, type ButtonProps } from "./Button";
import { Spinner } from "./Spinner";

type SubmitButtonProps = Omit<ButtonProps, "type"> & {
  /** Text shown while the form is submitting. */
  pendingText: string;
};

/** Submit button that shows a spinner while its parent <form> is pending. */
export function SubmitButton({ children, pendingText, disabled, ...props }: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending || disabled} aria-busy={pending} {...props}>
      {pending ? (
        <>
          <Spinner />
          {pendingText}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
