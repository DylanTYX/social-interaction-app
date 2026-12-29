import type { ComponentProps, ReactNode } from "react";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";

/** A card with a heading, an optional line under it, and a body. */
export function SectionCard({
  title,
  description,
  action,
  contentClassName,
  children,
  ...props
}: Omit<ComponentProps<typeof Card>, "title"> & {
  title: ReactNode;
  description?: ReactNode;
  /** Sits opposite the title from `sm` up. */
  action?: ReactNode;
  contentClassName?: string;
}) {
  return (
    <Card {...props}>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      {children && (
        <CardContent className={contentClassName}>{children}</CardContent>
      )}
    </Card>
  );
}
