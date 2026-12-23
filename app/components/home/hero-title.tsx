import { siteConfig } from "@/app/lib/site-config";
import { CanvasSphere } from "@/app/components/home/canvas-sphere";

/**
 * Scales with the column as one picture: the font size, set to fit the title on
 * one line, drives the sphere and the padding too.
 */
export function HeroTitle() {
  return (
    <section className="@container">
      <div className="relative flex items-center justify-center py-[2.222em] w-full overflow-hidden text-[min(3.75rem,calc(100cqw/8.8))]">
        <CanvasSphere />
        <h1 className="relative z-10 text-[1em] whitespace-nowrap leading-tight tracking-tighter text-foreground">
          <span className="font-normal text-muted">Welcome to</span>{" "}
          <span className="font-normal">{siteConfig.title}</span>
        </h1>
      </div>
    </section>
  );
}
