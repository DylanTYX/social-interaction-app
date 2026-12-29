import { cn } from "@/shared/lib/utils";

import { Reveal } from "./reveal";

const CONTAINER = "mx-auto max-w-295 px-6";

export function LandingContainer({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return <div className={cn(CONTAINER, className)} {...props} />;
}

interface LandingSectionProps extends React.ComponentProps<"section"> {
  /** A tinted ground, to separate neighbouring sections. */
  tinted?: boolean;
  containerClassName?: string;
}

export function LandingSection({
  tinted = false,
  className,
  containerClassName,
  children,
  ...props
}: LandingSectionProps) {
  return (
    <section
      className={cn(
        "py-16 md:py-24 lg:py-28",
        tinted && "bg-muted/50",
        className,
      )}
      {...props}
    >
      <LandingContainer className={containerClassName}>
        {children}
      </LandingContainer>
    </section>
  );
}

/** Copy on the left, a wider panel on the right. */
export function SplitSection(props: LandingSectionProps) {
  return (
    <LandingSection
      containerClassName="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16"
      {...props}
    />
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-[13.5px] font-semibold text-primary">{children}</p>;
}

export function SectionTitle({
  className,
  ...props
}: React.ComponentProps<"h2">) {
  return (
    <h2
      className={cn(
        "font-display text-[clamp(1.85rem,3.1vw,2.6rem)] leading-[1.1] font-bold tracking-tight text-balance text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function Lede({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      className={cn(
        "text-lg leading-relaxed text-pretty text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** The centred heading above a full-width section. */
export function SectionHead({
  eyebrow,
  title,
  lede,
}: {
  eyebrow: string;
  title: string;
  lede: string;
}) {
  return (
    <Reveal className="mx-auto mb-10 flex max-w-[60ch] flex-col items-center gap-3.5 text-center md:mb-14">
      <Eyebrow>{eyebrow}</Eyebrow>
      <SectionTitle>{title}</SectionTitle>
      <Lede>{lede}</Lede>
    </Reveal>
  );
}

/** The white panel that holds a mock of the product. */
export function LandingPanel({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-[14px] border border-border bg-card shadow-soft-md",
        className,
      )}
      {...props}
    />
  );
}

export function PanelLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
      {children}
    </p>
  );
}

/** A list whose items are marked with a small square. */
export function SquareListItem({
  markClassName = "bg-primary",
  className,
  children,
}: {
  markClassName?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <li
      className={cn(
        "grid grid-cols-[8px_1fr] items-start gap-3 text-[15px] leading-relaxed text-muted-foreground",
        className,
      )}
    >
      <span
        className={cn("mt-1.75 size-2 rounded-[2px]", markClassName)}
        aria-hidden
      />
      <span>{children}</span>
    </li>
  );
}
