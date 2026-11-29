import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCategoryById, getToolsByCategorySorted } from '@/lib/tool-categories'
import { ToolCard, TOOL_GRID, TOOLS_CONTAINER } from './ToolCard'

export default function CategoryToolsPage({ categoryId }: { categoryId: string }) {
  const category = getCategoryById(categoryId)
  if (!category) notFound()

  const tools = getToolsByCategorySorted(categoryId)
  const available = tools.filter((t) => !t.comingSoon)
  const comingSoon = tools.filter((t) => t.comingSoon)

  return (
    <div className="min-h-screen bg-paper dark:bg-gray-950">
      <div className={`${TOOLS_CONTAINER} pt-12 lg:pt-20 pb-10 lg:pb-14`}>
        <Link
          href="/tools"
          className="inline-flex items-center text-sm font-semibold text-leaf dark:text-green-300 hover:underline mb-8"
        >
          ← All tools
        </Link>
        <p className="text-base font-medium tracking-wide text-leaf dark:text-green-300 mb-5">
          {available.length} free tool{available.length !== 1 ? 's' : ''}
          {comingSoon.length > 0 && ` · ${comingSoon.length} coming soon`}
        </p>
        <h1 className="font-display font-light text-5xl sm:text-6xl lg:text-7xl leading-[1.05] tracking-[-0.03em] text-gray-900 dark:text-gray-50 mb-6">
          {category.name}
        </h1>
        <p className="text-xl leading-9 text-gray-700 dark:text-gray-400 max-w-2xl">{category.description}</p>
      </div>

      <section className={`${TOOLS_CONTAINER} pb-24 lg:pb-32`}>
        {available.length > 0 && (
          <div className={TOOL_GRID}>
            {available.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        )}

        {comingSoon.length > 0 && (
          <>
            <p className="text-base font-medium tracking-wide text-gray-600 dark:text-gray-400 mt-16 mb-5">Coming soon</p>
            <div className={TOOL_GRID}>
              {comingSoon.map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
