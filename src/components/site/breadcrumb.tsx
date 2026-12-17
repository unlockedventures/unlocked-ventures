import Link from 'next/link'

export type BreadcrumbItem = {
  label: string
  href: string
}

export function Breadcrumb({
  items,
  current,
  className,
}: {
  items: readonly BreadcrumbItem[]
  current: string
  className?: string
}) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-base leading-[22px] font-normal">
        {items.map((item, index) => (
          <li key={`${index}-${item.href}`} className="flex items-center gap-x-2">
            <Link
              href={item.href}
              className="rounded-sm text-[#5F6368] decoration-[#1CACAE] underline-offset-4 transition-colors hover:text-[#1CACAE] hover:underline focus-visible:text-[#1CACAE] focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1CACAE]"
            >
              {item.label}
            </Link>
            <span aria-hidden="true" className="text-[#B0B0B0]">
              /
            </span>
          </li>
        ))}
        <li aria-current="page" className="font-medium text-[#1CACAE]">
          {current}
        </li>
      </ol>
    </nav>
  )
}
