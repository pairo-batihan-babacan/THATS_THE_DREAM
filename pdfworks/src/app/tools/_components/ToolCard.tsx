import Link from 'next/link'
import { ToolIcon } from '@/components/ToolIcon'
import type { Tool } from '@/lib/tools-registry'

/**
 * Responsive grid shared by every tool listing (all tools + each category page):
 * 1 column on phones, growing to 4 on common desktops and 5 on wide screens.
 */
export const TOOL_GRID =
  'grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 lg:gap-5'

/** Wider than the landing page so a desktop row can hold more tools. */
export const TOOLS_CONTAINER = 'max-w-[1600px] mx-auto px-6 lg:px-12'

export function ToolCard({ tool }: { tool: Tool }) {
  return (
    <Link
      href={tool.comingSoon ? '#' : tool.route}
      className={`block h-full group ${tool.comingSoon ? 'cursor-default' : 'cursor-pointer'}`}
      aria-disabled={tool.comingSoon || undefined}
      tabIndex={tool.comingSoon ? -1 : undefined}
    >
      <div
        className={`h-full rounded-[24px] p-5 xl:p-6 flex flex-col justify-between gap-6 min-h-[172px] transition-colors duration-200 ${
          tool.comingSoon
            ? 'bg-sage/60 dark:bg-gray-900/60 opacity-60'
            : 'bg-sage dark:bg-gray-900 group-hover:bg-mint dark:group-hover:bg-gray-800'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="w-11 h-11 rounded-full bg-mint dark:bg-gray-800 text-forest dark:text-mint group-hover:bg-forest group-hover:text-gray-50 dark:group-hover:bg-mint dark:group-hover:text-gray-950 flex items-center justify-center flex-shrink-0 transition-colors">
            <ToolIcon name={tool.icon} className="w-5 h-5" />
          </div>
          {tool.comingSoon && (
            <span className="flex-shrink-0 text-xs font-semibold px-3 py-1 rounded-full bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
              Soon
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="font-display text-[1.3rem] leading-tight text-gray-900 dark:text-gray-50">{tool.name}</h3>
          <p className="text-sm leading-5 text-gray-700 dark:text-gray-400 line-clamp-2 min-h-[2.5rem]">{tool.description}</p>
        </div>
      </div>
    </Link>
  )
}
