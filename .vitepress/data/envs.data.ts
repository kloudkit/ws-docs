import { createMarkdownRenderer, defineLoader } from 'vitepress'
import type { MarkdownRenderer } from 'vitepress'
import fs from 'node:fs'
import { fromRoot, version } from '../../scripts/version.mjs'

export interface EnvVar {
  type: string
  default: string | boolean | number | null
  delimiter?: string
  reference?: string
  example?: string
  description: string
  longDescription?: string
  since?: string
  deprecated?: string
  env: string
  key: string
  md: {
    description: string
    longDescription?: string
    example?: string
  }
}

declare const data: Record<string, Record<string, EnvVar>>
export { data }

const file = fromRoot(version.data, 'env.json')

function toExampleMd(key: string, example: string): string {
  const MAX = 66

  const prefix = `${key}="`
  let line = prefix
  const out: string[] = []

  for (const word of example.trim().split(/\s+/)) {
    if (line.length + word.length + 1 > MAX) {
      out.push(`${line.trimEnd()} \\`)
      line = " ".repeat(prefix.length) + word
    } else {
      line += (line === prefix ? "" : " ") + word
    }
  }

  out.push(`${line}"`)

  return `\`\`\`sh
${out.join("\n")}
\`\`\``
}


function toEnv(meta: Omit<EnvVar, 'md' | 'key'>, md: MarkdownRenderer): EnvVar {
  return {
    ...meta,
    key: meta.env,
    md: {
      description: md.renderInline(meta.description),
      longDescription: meta.longDescription
        ? md.render(meta.longDescription)
        : undefined,
      example: meta.example
        ? md.render(toExampleMd(meta.env, meta.example))
        : undefined
    }
  }
}

export default defineLoader({
  watch: [file],
  async load(): Promise<typeof data> {
    const md = await createMarkdownRenderer(".", {}, version.base)

    const configs = JSON.parse(fs.readFileSync(file, 'utf8')) as {
      envs: Record<string, { name?: string, properties: Record<string, EnvVar> }>
    }

    const envs: Record<string, Record<string, EnvVar>> = {}

    for (const [group, groupDef] of Object.entries(configs.envs)) {
      envs[group] = {}

      for (const [key, meta] of Object.entries(groupDef.properties)) {
        envs[group][key] = toEnv(meta, md)
      }
    }

    return envs
  }
})
