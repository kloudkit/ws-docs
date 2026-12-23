import { useData, useRoute } from 'vitepress'

export interface Version {
  label: string
  path: string
}

interface MissingPage {
  title: string
  url: string
}

const KEY = 'ws-docs-missing-page'

export const useVersions = () => {
  const { page, site } = useData()
  const route = useRoute()

  const pageIn = (root: string) => root + route.path.slice(site.value.base.length)

  const load = async (): Promise<Version[]> => {
    const response = await fetch('/versions.json', { cache: 'no-cache' }).catch(() => null)

    return response?.ok ? response.json().catch(() => []) : []
  }

  const open = async (root: string) => {
    const target = pageIn(root)
    const response = await fetch(target, { method: 'HEAD' }).catch(() => null)

    if (response?.ok) {
      location.href = target + location.hash
      return
    }

    if (!page.value.isNotFound) {
      sessionStorage.setItem(KEY, JSON.stringify({ title: page.value.title, url: location.href }))
    }

    location.href = `${root}pages/`
  }

  return { load, open, pageIn }
}

export const takeMissingPage = (): MissingPage | null => {
  const saved = sessionStorage.getItem(KEY)

  sessionStorage.removeItem(KEY)

  return saved ? JSON.parse(saved) : null
}
