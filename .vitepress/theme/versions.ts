import { onMounted, shallowRef } from 'vue'
import { useData } from 'vitepress'

export interface Version {
  label: string
  pages: string[]
  path: string
}

interface Site {
  stars?: string
  versions: Version[][]
}

const FALLBACK = 'pages/'

const site = shallowRef<Site>()

let request: Promise<void> | undefined

const load = async () => {
  const response = await fetch('/site.json', { cache: 'no-cache' }).catch(() => null)

  if (response?.ok) {
    site.value = await response.json().catch(() => undefined)
  }
}

export const useSite = () => {
  onMounted(() => (request ??= load()))

  return site
}

export const useVersionLink = () => {
  const { hash, page } = useData()

  return ({ pages, path }: Version) => {
    const current = page.value.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')

    return location.origin + path + (pages.includes(current) ? current + hash.value : FALLBACK)
  }
}

export const missingPage = (versions: Version[], base: string, from: string) => {
  const { origin, pathname } = from ? new URL(from) : location
  const to = versions.find(({ path }) => path === base)
  const source = versions
    .filter(({ path }) => pathname.startsWith(path))
    .sort((a, b) => b.path.length - a.path.length)[0]

  if (!to || !source || source === to || origin !== location.origin) {
    return false
  }

  const name = pathname.slice(source.path.length)

  return location.pathname === base + FALLBACK && source.pages.includes(name) && !to.pages.includes(name)
}
