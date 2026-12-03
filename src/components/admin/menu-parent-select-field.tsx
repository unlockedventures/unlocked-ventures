'use client'

import { Button, FieldError, FieldLabel, useConfig, useField } from '@payloadcms/ui'

import { useMenuCatalog } from '@/components/admin/home-menu-source-field'

type FieldProps = { path: string; field: { label?: unknown } }

const selectStyle = {
  width: '100%',
  padding: '12px',
  border: '1px solid var(--theme-elevation-150)',
  background: 'var(--theme-input-bg)',
  color: 'var(--theme-text)',
  font: 'inherit',
}

export function MenuParentSelectField({ path, field }: FieldProps) {
  const { config } = useConfig()
  const { value, setValue, showError } = useField<string>({ path })
  const { items, loading, error, retry } = useMenuCatalog()
  const selected = items.find((item) => item.id === value)

  return (
    <div className="field-type" style={{ marginBottom: 16 }}>
      <FieldLabel
        path={path}
        label={typeof field.label === 'string' ? field.label : 'Header menu'}
        required
      />
      <FieldError path={path} showError={showError} />
      <select
        id={`field-${path}`}
        style={selectStyle}
        value={value || ''}
        disabled={loading || error}
        onChange={(event) => setValue(event.target.value || null)}
      >
        <option value="">{loading ? 'Loading Header menus…' : 'Select a Header menu'}</option>
        {value && !loading && !selected ? (
          <option value={value}>Saved menu (unavailable)</option>
        ) : null}
        {items.map((item) => (
          <option key={item.id} value={item.id ?? ''}>
            {item.label} — {item.href}
          </option>
        ))}
      </select>
      <p>
        Names, links and groups come from{' '}
        <a href={`${config.routes.admin}/globals/navigation`}>Header menu</a>. Renaming a menu there
        keeps it in this sidebar.
      </p>
      {error ? (
        <div role="alert">
          Could not load Header menus. Your saved choice is unchanged.{' '}
          <Button buttonStyle="secondary" onClick={retry}>
            Retry
          </Button>
        </div>
      ) : null}
      {!loading && !error && value && !selected ? (
        <p role="status">This menu was removed from Header menu. It is skipped on the site.</p>
      ) : null}
    </div>
  )
}
