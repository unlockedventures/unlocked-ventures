'use client'

import { useEffect, useRef, useState } from 'react'

import { Skeleton } from '@/components/ui/skeleton'
import type { VideoCard, YoutubePageContent } from '@/data/get-youtube-page'
import { Breadcrumb } from '@/components/site/breadcrumb'

const PAGE_SIZE = 9
const GRID_CLASS_NAME =
  'grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6'
const CARD_CLASS_NAME =
  'relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200/70 bg-white text-left shadow-sm'
const CARD_CONTENT_CLASS_NAME = 'flex min-w-0 flex-1 flex-col gap-1.5 p-4 lg:gap-2 min-[1440px]:p-5'

const providerLabel = { youtube: 'YouTube', vimeo: 'Vimeo' } as const

function PlayBadge() {
  return (
    <span
      aria-hidden="true"
      className="absolute top-1/2 left-1/2 z-10 inline-flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-transform duration-200 group-hover/card:scale-110"
    >
      <span className="ml-1 size-0 border-y-[10px] border-l-[16px] border-y-transparent border-l-white" />
    </span>
  )
}

function VideoCardButton({
  video,
  playLabel,
  onPlay,
}: {
  video: VideoCard
  playLabel: string
  onPlay: (video: VideoCard) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onPlay(video)}
      aria-label={`${playLabel}: ${video.title}`}
      className={`${CARD_CLASS_NAME} group/card cursor-pointer transition-shadow duration-200 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700`}
    >
      <span className="relative block aspect-video w-full shrink-0 overflow-hidden bg-slate-100">
        {video.imageSrc ? (
          <img
            src={video.imageSrc}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-100 to-teal-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/brand-logo.svg"
              alt=""
              className="h-auto w-1/2 max-w-[160px] opacity-60"
            />
          </span>
        )}
        <PlayBadge />
      </span>
      <span className={CARD_CONTENT_CLASS_NAME}>
        <span className="truncate font-sans text-xs leading-4 font-semibold tracking-wide text-[#015B5B] uppercase">
          {providerLabel[video.provider]}
        </span>
        <span className="line-clamp-2 font-sans text-base leading-[22px] font-semibold text-[#25282D] lg:text-lg lg:leading-[26px]">
          {video.title}
        </span>
        {video.description ? (
          <span className="line-clamp-2 font-sans text-sm leading-5 text-[#484D56]">
            {video.description}
          </span>
        ) : null}
      </span>
    </button>
  )
}

function VideoDialog({
  video,
  closeLabel,
  onClose,
}: {
  video: VideoCard | null
  closeLabel: string
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (video && !dialog.open) dialog.showModal()
    if (!video && dialog.open) dialog.close()
  }, [video])

  useEffect(() => {
    if (!video) return
    const root = document.documentElement
    const previous = root.style.overflow
    root.style.overflow = 'hidden'
    return () => {
      root.style.overflow = previous
    }
  }, [video])

  return (
    <dialog
      ref={dialogRef}
      aria-label={video?.title}
      onClose={onClose}
      onClick={(event) => {
        // A click on the backdrop lands on the dialog element itself.
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
      className="m-auto max-h-none w-[min(100vw_-_2rem,1100px,calc((100dvh_-_52px_-_2rem)*16/9))] max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-black/80"
    >
      {video ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <h2 className="min-w-0 truncate font-sans text-base leading-6 font-semibold text-white md:text-lg">
              {video.title}
            </h2>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label={closeLabel}
              className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
          <div className="relative aspect-video w-full overflow-hidden bg-black">
            {/* Mounted only while open, so closing the dialog stops playback. */}
            <iframe
              key={video.id}
              src={video.embedSrc}
              title={video.title}
              className="absolute inset-0 h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </div>
      ) : null}
    </dialog>
  )
}

export function VideoGallery({ content }: { content: YoutubePageContent }) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [playing, setPlaying] = useState<VideoCard | null>(null)
  const visible = content.videos.slice(0, visibleCount)
  const hasMore = visible.length < content.videos.length

  return (
    <div className="relative isolate flex w-full flex-col items-center bg-white p-0">
      <div className="relative mx-auto flex w-full max-w-[1440px] flex-col">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/about/hero-wave.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 hidden h-auto w-[min(48%,560px)] opacity-70 lg:block"
        />
        <div className="relative z-10 flex max-w-[800px] flex-col gap-4 px-4 pt-12 pb-12 sm:px-6 md:px-8 md:pt-16 md:pb-16 xl:px-14 xl:pt-20">
          <Breadcrumb
            items={[{ label: content.homeLabel, href: content.homeHref }]}
            current={content.currentLabel}
          />
          <h1 className="font-sans text-[2rem] leading-10 font-normal tracking-[-1px] text-[#33353F] sm:text-4xl sm:leading-[2.75rem] lg:text-5xl lg:leading-[56px]">
            {content.title}
          </h1>
          <p className="max-w-[740px] font-sans text-base leading-6 font-normal tracking-[0.36px] text-[#23313C] md:text-lg md:leading-[27px]">
            {content.description}
          </p>
        </div>
      </div>

      <section className="w-full bg-[#F3F4F9] py-10 md:py-[60px]" aria-label={content.title}>
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 sm:px-6 md:gap-12 md:px-8 xl:px-14">
          {visible.length === 0 ? (
            <p className="font-sans text-base text-[#23313C]">{content.emptyLabel}</p>
          ) : (
            <ul className={GRID_CLASS_NAME}>
              {visible.map((video) => (
                <li key={video.id} className="min-w-0">
                  <VideoCardButton
                    video={video}
                    playLabel={content.playLabel}
                    onPlay={setPlaying}
                  />
                </li>
              ))}
            </ul>
          )}

          {hasMore ? (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                className="inline-flex h-[60px] cursor-pointer items-center gap-2.5 border border-[#484D56] bg-transparent px-5 font-sans text-base leading-[22px] font-normal text-[#484D56] transition-colors hover:bg-white"
              >
                {content.seeMoreLabel}
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <VideoDialog
        video={playing}
        closeLabel={content.closeLabel}
        onClose={() => setPlaying(null)}
      />
    </div>
  )
}

export function VideoGallerySkeleton() {
  return (
    <div className="flex w-full flex-col items-center bg-white" aria-hidden="true">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-4 pt-12 pb-12 sm:px-6 md:px-8 md:pt-16 md:pb-16 xl:px-14 xl:pt-20">
        <Skeleton className="h-[22px] w-40 rounded-sm bg-[#E4E6EA]" />
        <Skeleton className="h-10 w-72 max-w-full rounded-sm bg-[#E4E6EA] lg:h-14 lg:w-96" />
        <Skeleton className="h-6 w-full max-w-[740px] rounded-sm bg-[#E4E6EA]" />
      </div>
      <div className="w-full bg-[#F3F4F9] py-10 md:py-[60px]">
        <ul
          className={`mx-auto w-full max-w-[1440px] px-4 sm:px-6 md:px-8 xl:px-14 ${GRID_CLASS_NAME}`}
        >
          {Array.from({ length: 6 }, (_, index) => (
            <li key={index} className={CARD_CLASS_NAME}>
              <Skeleton className="aspect-video w-full rounded-none bg-[#E4E6EA]" />
              <div className={CARD_CONTENT_CLASS_NAME}>
                <Skeleton className="h-4 w-1/4 rounded-sm bg-[#E4E6EA]" />
                <Skeleton className="h-5 w-full rounded-sm bg-[#E4E6EA]" />
                <Skeleton className="h-5 w-4/5 rounded-sm bg-[#E4E6EA]" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
