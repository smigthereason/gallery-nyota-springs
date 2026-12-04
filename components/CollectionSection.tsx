"use client";
import { useEffect, useRef } from "react";
import MediaImage from "@/components/MediaImage";
import { gridPhoto } from "@/lib/delivery-media";
import { GRID_SIZES, GRID_QUALITY } from "@/lib/media-policy";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { categories } from "@/lib/collections";
import type { Photo } from "@/lib/photos";
import { PHOTO_BATCH_SIZE, photoBatches } from "@/lib/photo-batches";
type Props = {
  selected: string;
  filtered: Photo[];
  visible: Photo[];
  showAll: boolean;
  expanding: boolean;
  onSelect: (id: string) => void;
  onShowAll: () => void;
  onOpen: (index: number) => void;
};
export default function CollectionSection({
  selected,
  filtered,
  visible,
  showAll,
  expanding,
  onSelect,
  onShowAll,
  onOpen,
}: Props) {
  const batches = photoBatches(visible);
  const hasMore = filtered.length > PHOTO_BATCH_SIZE;
  const statusRef = useRef<HTMLParagraphElement>(null);
  const focusStatus = useRef(false);
  useEffect(() => {
    if (showAll && focusStatus.current) {
      statusRef.current?.focus({ preventScroll: true });
      focusStatus.current = false;
    }
  }, [showAll]);
  useEffect(() => { focusStatus.current = false; }, [selected]);
  const renderBatch = (batch: Photo[], batchIndex: number) => (
    <div
      key={batchIndex}
      className="columns-1 gap-3 min-[520px]:columns-2 sm:gap-4 lg:columns-3 xl:columns-4"
    >
      {batch.map((photo, i) => {
        const index = batchIndex * PHOTO_BATCH_SIZE + i;
        return (
          <button
            key={photo.id}
            onClick={() => onOpen(index)}
            aria-label={`View ${photo.title}, photograph ${index + 1}`}
            className="photo-card group mb-3 block w-full sm:mb-4 break-inside-avoid overflow-hidden text-left"
          >
            <span
              className="relative block w-full overflow-hidden bg-[#dedbd0]"
              style={{ aspectRatio: `${photo.width}/${photo.height}` }}
            >
              <MediaImage
                src={photo.src}
                previewSrc={gridPhoto(photo.src)}
                alt={`${photo.title}, ${photo.filename}`}
                fill
                sizes={GRID_SIZES}
                quality={GRID_QUALITY}
                loading="lazy"
                showLoading
                className="object-cover transition-transform duration-700 group-hover:scale-[1.045]"
              />
            </span>
            <span className="flex items-center justify-between gap-2 py-3 text-sm text-[#24382e]">
              <span>{photo.title}</span>
              <ArrowUpRight size={17} />
            </span>
          </button>
        );
      })}
    </div>
  );
  return (
    <section
      id="collection"
      className="scroll-mt-[76px] bg-[#f5f2e9] px-4 pt-12 pb-16 min-[380px]:px-5 sm:scroll-mt-20 sm:pt-20 sm:pb-24 sm:px-8 lg:px-12 lg:pt-28 xl:px-20"
    >
      <div className="reveal-section mx-auto flex max-w-[1450px] flex-wrap items-end justify-between gap-4 pb-7 sm:gap-6 sm:pb-8">
        <div>
          <p className="mb-4 text-[11px] tracking-[.25em] text-[#786f60] uppercase">
            Stories in still frames
          </p>

          <h2 className="font-serif text-[clamp(2.15rem,9vw,3.5rem)] sm:text-[clamp(2.6rem,5.5vw,5.5rem)] leading-none text-[#20352c]">
            Explore the <em>collection.</em>
          </h2>
        </div>

        <span className="text-xs tracking-widest text-[#746e63]">
          {filtered.length.toString().padStart(2, "0")} PHOTOGRAPHS
        </span>
      </div>
        <div className="-mx-4 mb-8 flex max-w-[1450px] gap-2 overflow-x-auto overscroll-x-contain px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-[380px]:-mx-5 min-[380px]:px-5 sm:mx-auto sm:mb-10 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          {[{ id: "all", title: "All moments" }, ...categories].map((c) => (
            <button
              key={c.id}
              onClick={() => onSelect(c.id)}
              aria-pressed={selected === c.id}
              className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs transition sm:px-5 ${selected === c.id ? "border-[#20352c] bg-[#20352c] text-white" : "border-[#c9c4b6] text-[#3c473c] hover:bg-[#e9e5db]"}`}
            >
              {c.title}
            </button>
          ))}
        </div>
        {selected !== "all" && (
          <div className="mx-auto mb-8 max-w-[1450px]">
            <p className="text-xs tracking-widest uppercase text-[#7b766a]">
              The collection /{" "}
              {categories.find((c) => c.id === selected)?.title}
            </p>
            <p className="mt-3 max-w-2xl font-serif text-xl text-[#263b30]">
              {categories.find((c) => c.id === selected)?.intro}
            </p>
          </div>
        )}
        <div key={selected} id="collection-photographs" className="mx-auto max-w-[1450px]">
          {batches[0] && renderBatch(batches[0], 0)}
          {hasMore && (
            <div className="my-10 text-center sm:my-12">
              {!showAll && (
                <button
                  type="button"
                  onClick={(event) => {
                    if (expanding) return;
                    focusStatus.current = event.detail === 0;
                    onShowAll();
                  }}
                  aria-disabled={expanding}
                  aria-expanded={showAll}
                  aria-controls="collection-more-photographs"
                  className="inline-flex items-center gap-4 rounded-full border border-[#20352c] px-7 py-3 text-sm text-[#20352c] hover:bg-[#20352c] hover:text-white aria-disabled:cursor-wait aria-disabled:opacity-70"
                >
                  {expanding ? "Loading photographs…" : "View all photographs"}
                  {expanding ? <span aria-hidden="true" className="nyota-loading-dot" /> : <ArrowDownRight size={18} />}
                </button>
              )}
              <p ref={statusRef} tabIndex={-1} role="status" className="text-xs text-[#665f53]">
                {expanding ? "Preparing photographs…" : showAll ? `Showing all ${filtered.length} photographs. Images load as you scroll.` : ""}
              </p>
            </div>
          )}
          <div id="collection-more-photographs" aria-busy={expanding}>
            {batches.slice(1).map((batch, i) => renderBatch(batch, i + 1))}
          </div>
        </div>
        {filtered.length === 0 && (
          <div className="mx-auto max-w-[1450px] py-20 text-center">
            <h3 className="font-serif text-3xl">Moments coming soon.</h3>
            <p className="mt-3 text-sm text-[#665f53]">
              Photographs will appear once their WordPress URLs are available.
            </p>
          </div>
        )}
        {!expanding && filtered.length > 0 && visible.length === filtered.length && (
          <div className="mx-auto mt-12 max-w-[1450px] border-t border-[#d4cfc0] pt-6 text-center">
            <p className="text-xs uppercase tracking-[.2em] text-[#746e63]">End of the collection</p>
            <p className="mt-2 text-sm text-[#20352c]">{filtered.length} photographs · Continue exploring our films below.</p>
          </div>
        )}
      </section>
  );
}
