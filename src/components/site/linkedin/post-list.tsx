'use client'

import { useRef, useState } from 'react'

import { Breadcrumb } from '@/components/site/breadcrumb'
import { Skeleton } from '@/components/ui/skeleton'
import type { LinkedinCard, LinkedinPageContent } from '@/data/get-linkedin-page'

const PAGE_SIZE = 9
const COLLAPSED_IMAGES = 4
const LONG_TEXT = 220
const LONG_LINES = 6
const GRID_CLASS_NAME = 'grid grid-cols-1 items-start gap-5 md:grid-cols-2 lg:gap-6 xl:grid-cols-3'
const CARD_CLASS_NAME =
  'flex h-[560px] w-full min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200/70 bg-white shadow-sm'
const LINK_CLASS_NAME =
  'font-semibold text-[#015B5B] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#015B5B]'

type WrittenPost = Extract<LinkedinCard, { kind: 'written' }>

function PostText({ text }: { text: string }) {
  return text.split(/(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]])/g).map((part, index) =>
    index % 2 ? (
      <a
        key={index}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className={`${LINK_CLASS_NAME} break-all`}
      >
        {part}
      </a>
    ) : (
      part
    ),
  )
}

/** Collapsed, the pictures fill the space left in the card; expanded, they keep their shape. */
function PostImages({ images, expanded }: { images: WrittenPost['images']; expanded: boolean }) {
  const shown = expanded ? images : images.slice(0, COLLAPSED_IMAGES)
  const hidden = images.length - shown.length
  const single = shown.length === 1
  const shape = (index: number) => {
    if (!expanded) return index === 0 && shown.length % 2 ? 'col-span-2' : ''
    return single ? 'aspect-[4/3]' : 'aspect-square'
  }

  return (
    <ul
      className={`grid gap-0.5 ${single ? 'grid-cols-1' : 'grid-cols-2'} ${expanded ? '' : 'h-full auto-rows-fr'}`}
    >
      {shown.map((image, index) => (
        <li
          key={`${index}-${image.src}`}
          className={`relative min-h-0 overflow-hidden bg-slate-100 ${shape(index)}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.src}
            alt={image.alt}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
          {hidden > 0 && index === shown.length - 1 ? (
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center bg-black/50 font-sans text-2xl font-semibold text-white"
            >
              +{hidden}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

function ArticlePreview({
  article,
  expanded,
}: {
  article: NonNullable<WrittenPost['article']>
  expanded: boolean
}) {
  return (
    <a
      href={article.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group/article flex h-full flex-col border-t border-slate-200/70 bg-[#F3F4F9] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#015B5B]"
    >
      {article.image ? (
        <span
          className={`relative block w-full overflow-hidden bg-slate-100 ${expanded ? 'aspect-[1200/627]' : 'min-h-0 flex-1'}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={article.image.src}
            alt={article.image.alt}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </span>
      ) : null}
      <span className="flex min-w-0 shrink-0 flex-col gap-1 px-5 py-4 font-sans">
        <span className="line-clamp-2 text-base leading-[22px] font-semibold text-[#25282D] underline-offset-4 group-hover/article:underline">
          {article.title}
        </span>
        {article.description ? (
          <span className="line-clamp-2 text-sm leading-5 text-[#484D56]">
            {article.description}
          </span>
        ) : null}
        <span className="truncate text-xs leading-4 text-[#5F6368]">{article.host}</span>
      </span>
    </a>
  )
}

function LinkedinLink({ url, label }: { url: string; label: string }) {
  return (
    <div className="shrink-0 border-t border-slate-200/70 px-5 py-4">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={`${LINK_CLASS_NAME} font-sans text-sm leading-5`}
      >
        {label}
      </a>
    </div>
  )
}

function WrittenCard({ post, content }: { post: WrittenPost; content: LinkedinPageContent }) {
  const [expanded, setExpanded] = useState(false)
  const body = useRef<HTMLDivElement>(null)
  const fillsCard = post.images.length > 0 || Boolean(post.article?.image)
  const toggle = () => {
    if (expanded) body.current?.scrollTo({ top: 0 })
    setExpanded((value) => !value)
  }
  const canExpand =
    post.text.length > LONG_TEXT ||
    post.text.split('\n').length > LONG_LINES ||
    post.images.length > COLLAPSED_IMAGES

  return (
    <article className={CARD_CLASS_NAME}>
      {/* Expanded text scrolls inside the card, so the card keeps its height. */}
      <div
        ref={body}
        className={`flex min-h-0 flex-1 flex-col ${expanded ? 'overflow-y-auto overscroll-contain' : 'overflow-hidden'}`}
      >
        <div className="flex shrink-0 flex-col gap-4 p-5">
          <header className="flex min-w-0 flex-col gap-0.5 font-sans">
            <p className="truncate text-base leading-[22px] font-semibold text-[#25282D]">
              {content.authorLabel}
            </p>
            {post.date ? (
              <time dateTime={post.date.iso} className="text-xs leading-4 text-[#5F6368]">
                {post.date.label}
              </time>
            ) : null}
          </header>
          <p
            className={`font-sans text-base leading-6 break-words whitespace-pre-line text-[#23313C] ${canExpand && !expanded ? 'line-clamp-6' : ''}`}
          >
            <PostText text={post.text} />
          </p>
          {canExpand ? (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={toggle}
              className={`${LINK_CLASS_NAME} cursor-pointer self-start font-sans text-sm leading-5`}
            >
              {expanded ? content.readLessLabel : content.readMoreLabel}
            </button>
          ) : null}
        </div>
        {post.images.length > 0 || post.article ? (
          <div className={expanded || !fillsCard ? 'shrink-0' : 'min-h-0 flex-1'}>
            {post.images.length > 0 ? (
              <PostImages images={post.images} expanded={expanded} />
            ) : null}
            {post.article ? <ArticlePreview article={post.article} expanded={expanded} /> : null}
          </div>
        ) : null}
      </div>
      {post.linkedinUrl ? <LinkedinLink url={post.linkedinUrl} label={content.viewLabel} /> : null}
    </article>
  )
}

export function PostList({ content }: { content: LinkedinPageContent }) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const visible = content.posts.slice(0, visibleCount)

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
              {visible.map((post) => (
                <li key={post.id} className="min-w-0">
                  {post.kind === 'embed' ? (
                    <div className={CARD_CLASS_NAME}>
                      <iframe
                        src={post.embedSrc}
                        title={post.title}
                        loading="lazy"
                        allowFullScreen
                        referrerPolicy="strict-origin-when-cross-origin"
                        className="min-h-0 w-full flex-1 border-0"
                      />
                      <LinkedinLink url={post.linkedinUrl} label={content.viewLabel} />
                    </div>
                  ) : (
                    <WrittenCard post={post} content={content} />
                  )}
                </li>
              ))}
            </ul>
          )}

          {visible.length < content.posts.length ? (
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
    </div>
  )
}

export function PostListSkeleton() {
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
            <li key={index} className={`${CARD_CLASS_NAME} gap-3 p-5`}>
              <Skeleton className="h-5 w-1/2 rounded-sm bg-[#E4E6EA]" />
              <Skeleton className="h-4 w-1/4 rounded-sm bg-[#E4E6EA]" />
              <Skeleton className="h-32 w-full rounded-sm bg-[#E4E6EA]" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
