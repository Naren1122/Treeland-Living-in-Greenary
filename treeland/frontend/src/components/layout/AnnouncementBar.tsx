import Link from "next/link";

function AnnouncementItems() {
  return (
    <div className="flex shrink-0 items-center gap-10 pr-10">
      <span>
        Thoughtfully potted in Kathmandu · Cash on Delivery available ·{" "}
        <Link href="/collections/all" className="underline underline-offset-4 hover:opacity-85">
          Explore New Arrivals
        </Link>
      </span>
      <span aria-hidden="true">·</span>
      <span>Nursery-acclimated plants &amp; artisan ceramic planters</span>
      <span aria-hidden="true">·</span>
    </div>
  );
}

export function AnnouncementBar() {
  return (
    <div className="overflow-hidden bg-primary py-2 text-xs tracking-wide text-primary-foreground">
      <div className="animate-treeland-marquee flex w-max whitespace-nowrap hover:[animation-play-state:paused]">
        <AnnouncementItems />
        <div aria-hidden="true" className="flex shrink-0">
          <AnnouncementItems />
        </div>
      </div>
    </div>
  );
}
