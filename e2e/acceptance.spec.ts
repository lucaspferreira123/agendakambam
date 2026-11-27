import { expect, test } from '@playwright/test'

const today = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

test('cadastro, Hoje, conclusão/reabertura, exclusão, filtros e backup', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/hoje')
  const offlineNotice = page.locator('.pwa-notice')
  await offlineNotice.waitFor({ state: 'visible', timeout: 3_000 }).catch(() => undefined)
  if (await offlineNotice.isVisible())
    await offlineNotice.getByRole('button', { name: 'Fechar aviso' }).click()
  const taskTitle = `QA aceite tarefa ${Date.now()}`
  await expect(page.getByRole('heading', { name: 'Hoje' })).toBeVisible()
  await page.getByRole('button', { name: 'Criar tarefa' }).click()
  await page.getByLabel(/Título/).fill(taskTitle)
  await page.getByLabel('Data *').fill(today())
  await page.getByLabel('Horário *').fill('10:00')
  await page.getByRole('button', { name: 'Salvar tarefa' }).click()
  await expect(page.getByRole('heading', { name: taskTitle })).toBeVisible()

  await page.getByRole('button', { name: 'Editar' }).click()
  await expect(page.getByRole('heading', { name: 'Editar tarefa' })).toBeVisible()
  await page.getByLabel(/Título/).fill(`${taskTitle} editada`)
  await page.getByRole('button', { name: 'Salvar alterações' }).click()
  await expect(page.getByRole('heading', { name: `${taskTitle} editada` })).toBeVisible()

  await page.getByRole('button', { name: 'Concluir' }).click()
  await expect(page.getByText('Tarefa concluída.')).toBeVisible()
  await page.getByRole('button', { name: 'Reabrir' }).click()
  await expect(page.getByText('Tarefa reaberta.')).toBeVisible()

  await page.getByRole('button', { name: 'Kanban' }).click()
  await expect(page).toHaveURL(/\/kanban$/)
  await expect(page.getByRole('heading', { name: `${taskTitle} editada` })).toBeVisible()
  await page.getByRole('button', { name: 'Esta semana' }).click()
  await expect(page.getByText('Tarefas desta semana')).toBeVisible()
  await page.getByRole('button', { name: 'Todas as tarefas' }).click()
  await expect(page.getByText('Todas as tarefas')).toBeVisible()
  await page.getByRole('button', { name: 'Data específica' }).click()
  await page.getByLabel('Filtrar Kanban por data específica').fill(today())
  await expect(page.getByRole('heading', { name: `${taskTitle} editada` })).toBeVisible()

  await page.getByRole('button', { name: 'Excluir' }).click()
  await expect(page.getByRole('heading', { name: 'Excluir tarefa?' })).toBeVisible()
  await page.getByRole('button', { name: 'Excluir tarefa' }).click()
  await expect(page.getByRole('heading', { name: `${taskTitle} editada` })).toHaveCount(0)

  await page.locator('.actions-menu summary').click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar tarefas' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^agenda-kambam-backup-.*\.json$/)

  const backup = { schemaVersion: 1, exportedAt: new Date().toISOString(), tasks: [] }
  await page.getByRole('button', { name: 'Restaurar backup' }).click()
  await page.getByLabel('Selecionar arquivo JSON de backup').setInputFiles({
    name: 'vazio.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  })
  await expect(page.getByRole('heading', { name: 'Revisar importação' })).toBeVisible()
  await page.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByRole('heading', { name: 'Revisar importação' })).toHaveCount(0)
})

test('layout mobile mantém as duas colunas, tema escuro e ações sem arrastar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/kanban')
  await expect(page.getByRole('heading', { name: 'A fazer' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Concluído' })).toBeVisible()
  const measurements = await page.evaluate(() => {
    const columns = [...document.querySelectorAll<HTMLElement>('.kanban-column')]
    const [todo, done] = columns.map((column) => column.getBoundingClientRect())
    return {
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
      sideBySide: todo.right <= done.left,
      background: getComputedStyle(document.body).backgroundColor,
    }
  })
  expect(measurements.sideBySide).toBe(true)
  expect(measurements.documentWidth).toBeLessThanOrEqual(measurements.viewportWidth)
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  const manifest = await page.evaluate(async () => {
    const response = await fetch('/manifest.webmanifest')
    return response.json() as Promise<{ name: string; display: string; icons: unknown[] }>
  })
  expect(manifest.name).toContain('Agenda Kambam')
  expect(manifest.display).toBe('standalone')
  expect(manifest.icons.length).toBeGreaterThan(0)

  for (const width of [320, 360, 375, 768, 1280]) {
    await page.setViewportSize({ width, height: 812 })
    const layout = await page.evaluate(() => {
      const columns = [...document.querySelectorAll<HTMLElement>('.kanban-column')].map(
        (column) => column.getBoundingClientRect(),
      )
      return {
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: document.documentElement.clientWidth,
        columns,
      }
    })
    expect(layout.documentWidth).toBeLessThanOrEqual(layout.viewportWidth)
    expect(layout.columns[0].right).toBeLessThanOrEqual(layout.columns[1].left)
  }
})

test('app permite criar tarefa após carregar shell e ficar offline', async ({
  page,
  context,
}) => {
  await page.goto('/hoje')
  await expect(page.getByRole('heading', { name: 'Hoje' })).toBeVisible()
  await page.waitForTimeout(500)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Hoje' })).toBeVisible()
  await page.getByRole('button', { name: 'Criar tarefa' }).click()
  await page.getByLabel(/Título/).fill('Tarefa offline QA')
  await page.getByLabel('Data *').fill(today())
  await page.getByLabel('Horário *').fill('11:00')
  await page.getByRole('button', { name: 'Salvar tarefa' }).click()
  await expect(page.getByRole('heading', { name: 'Tarefa offline QA' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Tarefa offline QA' })).toBeVisible()
  await page.getByRole('button', { name: 'Editar' }).click()
  await page.getByLabel(/Título/).fill('Tarefa offline editada')
  await page.getByRole('button', { name: 'Salvar alterações' }).click()
  await expect(
    page.getByRole('heading', { name: 'Tarefa offline editada' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Concluir' }).click()
  await expect(page.getByText('Tarefa concluída.')).toBeVisible()
  await page.getByRole('button', { name: 'Reabrir' }).click()
  await expect(page.getByText('Tarefa reaberta.')).toBeVisible()
  await page.getByRole('button', { name: 'Excluir' }).click()
  await page.getByRole('button', { name: 'Excluir tarefa' }).click()
  await expect(page.getByRole('heading', { name: 'Tarefa offline editada' })).toHaveCount(
    0,
  )
})

test('formulário principal pode ser operado com teclado e mantém rótulos acessíveis', async ({
  page,
}) => {
  await page.goto('/hoje')
  await page.getByRole('button', { name: 'Criar tarefa' }).click()
  await expect(page.locator('#task-title')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.locator('#task-description')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.locator('#task-date')).toBeFocused()
  const unlabeledButtons = await page
    .locator('button')
    .evaluateAll(
      (buttons) =>
        buttons.filter(
          (button) =>
            !button.textContent?.trim() &&
            !button.getAttribute('aria-label') &&
            !button.getAttribute('title'),
        ).length,
    )
  expect(unlabeledButtons).toBe(0)
})
