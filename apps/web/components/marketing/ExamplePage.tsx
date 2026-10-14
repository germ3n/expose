import { examplePage, type ExamplePageRef } from "@/lib/demo/examples";
import { cn } from "@/lib/utils";

/** One page of a real example brochure (pre-rendered image), sized like a rendered page (A4 portrait). */
export function ExamplePage({ page, className, shadow = true, eager }: { page: ExamplePageRef; className?: string; shadow?: boolean; eager?: boolean }) {
  const { src } = examplePage(page);
  return (
    <img
      src={src}
      alt=""
      width={1200}
      height={1699}
      loading={eager ? "eager" : "lazy"}
      className={cn("block aspect-[1200/1699] w-full bg-white object-cover", shadow && "shadow-md ring-1 ring-black/5", className)}
    />
  );
}
