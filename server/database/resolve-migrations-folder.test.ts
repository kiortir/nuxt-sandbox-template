import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { resolveMigrationsFolder } from './resolve-migrations-folder'

describe('resolveMigrationsFolder', () => {
  // dev: миграции лежат в исходниках приложения; docker: копия рядом с .output.
  const devRoot = mkdtempSync(resolve(tmpdir(), 'shared-db-mig-dev-'))
  const dockerRoot = mkdtempSync(resolve(tmpdir(), 'shared-db-mig-docker-'))
  const emptyRoot = mkdtempSync(resolve(tmpdir(), 'shared-db-mig-empty-'))

  mkdirSync(resolve(devRoot, 'server/database/migrations/sqlite'), { recursive: true })
  mkdirSync(resolve(dockerRoot, 'migrations/sqlite'), { recursive: true })

  afterAll(() => {
    for (const root of [devRoot, dockerRoot, emptyRoot]) {
      rmSync(root, { recursive: true, force: true })
    }
  })

  it('находит миграции в исходниках приложения (dev)', () => {
    expect(resolveMigrationsFolder({ cwd: devRoot })).toBe(
      resolve(devRoot, 'server/database/migrations/sqlite'),
    )
  })

  it('находит копию миграций из образа (docker)', () => {
    expect(resolveMigrationsFolder({ cwd: dockerRoot })).toBe(
      resolve(dockerRoot, 'migrations/sqlite'),
    )
  })

  it('если папки нет нигде — бросает с проверенными путями', () => {
    // [\\/] — на Windows resolve() даёт пути с \.
    expect(() => resolveMigrationsFolder({ cwd: emptyRoot })).toThrow(/migrations[\\/]sqlite/)
  })
})
