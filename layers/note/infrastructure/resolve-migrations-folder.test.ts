import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { resolveMigrationsFolder } from './resolve-migrations-folder'

describe('resolveMigrationsFolder', () => {
  // dev: миграции лежат в исходниках слоя; docker: копия рядом с .output.
  const devRoot = mkdtempSync(resolve(tmpdir(), 'note-mig-dev-'))
  const dockerRoot = mkdtempSync(resolve(tmpdir(), 'note-mig-docker-'))
  const emptyRoot = mkdtempSync(resolve(tmpdir(), 'note-mig-empty-'))

  mkdirSync(resolve(devRoot, 'layers/note/infrastructure/migrations/sqlite'), { recursive: true })
  mkdirSync(resolve(dockerRoot, 'migrations/note/sqlite'), { recursive: true })

  afterAll(() => {
    for (const root of [devRoot, dockerRoot, emptyRoot]) {
      rmSync(root, { recursive: true, force: true })
    }
  })

  it('находит миграции в исходниках слоя (dev)', () => {
    expect(resolveMigrationsFolder({ cwd: devRoot })).toBe(
      resolve(devRoot, 'layers/note/infrastructure/migrations/sqlite'),
    )
  })

  it('находит копию миграций из образа (docker)', () => {
    expect(resolveMigrationsFolder({ cwd: dockerRoot })).toBe(
      resolve(dockerRoot, 'migrations/note/sqlite'),
    )
  })

  it('если папки нет нигде — бросает с проверенными путями', () => {
    expect(() => resolveMigrationsFolder({ cwd: emptyRoot })).toThrow(/note\/sqlite/)
  })
})
