import { readData, writePartial } from './lib.mjs'

const title = (group, data) => data.name ?? group.charAt(0).toUpperCase() + group.slice(1)

export const render = envs => {
  const groups = Object.entries(envs).map(([group, data]) => {
    const vars = Object.keys(data.properties ?? {}).map(key => `<EnvVarSection group="${group}" name="${key}" />`)

    return [`## ${title(group, data)}`, '', ...(vars.length ? [vars.join('\n---\n\n')] : [])].join('\n')
  })

  return `${groups.join('\n')}\n`
}

export const generate = () => {
  writePartial('environment-variables.md', render(readData('env.reference.yaml').envs))
}
