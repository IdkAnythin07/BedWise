import { forwardRef } from "react";
import { Button, type ButtonProps } from "./button";

export type SubmitButtonProps = Omit<ButtonProps, "type">;

/** Form submit button defaulting to the BedWise microcopy "Prescribe Me!". */
export const SubmitButton = forwardRef<HTMLButtonElement, SubmitButtonProps>(
  function SubmitButton({ children = "Prescribe Me!", ...props }, ref) {
    return (
      <Button ref={ref} type="submit" {...props}>
        {children}
      </Button>
    );
  },
);
