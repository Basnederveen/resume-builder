import { experiencesApi, projectsApi, educationApi, type Crud } from './library'
import type { FieldDef } from '../components/CrudSection'

const fmtRange = (s?: string | null, e?: string | null) =>
  s || e ? `${s?.slice(0, 7) ?? '?'} – ${e?.slice(0, 7) ?? 'present'}` : ''

export interface OwnerConfig {
  key: string                                   // route segment + query key
  title: string                                 // singular label
  ownerType?: 'Experience' | 'Project'          // present => has bullets
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  api: Crud<any, Record<string, unknown>>
  fields: FieldDef[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  primary: (item: any) => string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  secondary?: (item: any) => string
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asCrud = (c: Crud<any, any>) => c as Crud<any, Record<string, unknown>>

export const ownerConfigs: Record<string, OwnerConfig> = {
  experiences: {
    key: 'experiences', title: 'Experience', ownerType: 'Experience', api: asCrud(experiencesApi),
    primary: (e) => [e.role, e.company].filter(Boolean).join(' · ') || 'Untitled experience',
    secondary: (e) => [e.location, fmtRange(e.startDate, e.endDate)].filter(Boolean).join('  ·  '),
    fields: [
      { name: 'role', label: 'Role', required: true },
      { name: 'company', label: 'Company', required: true },
      { name: 'location', label: 'Location' },
      { name: 'employmentType', label: 'Employment type' },
      { name: 'startDate', label: 'Start', type: 'date' },
      { name: 'endDate', label: 'End', type: 'date' },
    ],
  },
  projects: {
    key: 'projects', title: 'Project', ownerType: 'Project', api: asCrud(projectsApi),
    primary: (p) => p.name || 'Untitled project',
    secondary: (p) => [p.client, fmtRange(p.startDate, p.endDate)].filter(Boolean).join('  ·  '),
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'client', label: 'Client' },
      { name: 'url', label: 'URL' },
      { name: 'startDate', label: 'Start', type: 'date' },
      { name: 'endDate', label: 'End', type: 'date' },
      { name: 'summary', label: 'Summary', type: 'multiline' },
    ],
  },
  education: {
    key: 'education', title: 'Education', api: asCrud(educationApi),
    primary: (e) => e.school || 'Untitled education',
    secondary: (e) => [e.degree, e.field, fmtRange(e.startDate, e.endDate)].filter(Boolean).join('  ·  '),
    fields: [
      { name: 'school', label: 'School', required: true },
      { name: 'degree', label: 'Degree' },
      { name: 'field', label: 'Field' },
      { name: 'startDate', label: 'Start', type: 'date' },
      { name: 'endDate', label: 'End', type: 'date' },
      { name: 'notes', label: 'Notes', type: 'multiline' },
    ],
  },
}
