import { useState } from 'react'
import { Box, Tab, Tabs } from '@mui/material'
import CrudSection from '../components/CrudSection'
import ProfileForm from '../components/ProfileForm'
import PageHeader from '../components/PageHeader'
import {
  experiencesApi, projectsApi, educationApi, skillsApi, tagsApi, blocksApi, type Crud,
} from '../lib/library'
import type { Experience, Project, Education, Skill, Tag, ContentBlock } from '../lib/types'

const fmtRange = (s?: string | null, e?: string | null) =>
  s || e ? `${s?.slice(0, 7) ?? '?'} – ${e?.slice(0, 7) ?? 'present'}` : ''

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asCrud = (c: Crud<any, any>) => c as Crud<any, Record<string, unknown>>

export default function Library() {
  const [tab, setTab] = useState(0)

  return (
    <Box>
      <PageHeader
        title="Career Library"
        subtitle="Your single source of truth. Everything here can be pulled into any resume variant."
      />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }} variant="scrollable">
        <Tab label="Profile" /><Tab label="Experiences" /><Tab label="Projects" />
        <Tab label="Education" /><Tab label="Skills" /><Tab label="Bullets" /><Tab label="Tags" />
      </Tabs>

      {tab === 0 && <ProfileForm />}

      {tab === 1 && (
        <CrudSection<Experience>
          title="Experience" queryKey="experiences" api={asCrud(experiencesApi)}
          primary={(e) => `${e.role} · ${e.company}`}
          secondary={(e) => [e.location, fmtRange(e.startDate, e.endDate)].filter(Boolean).join('  ·  ')}
          fields={[
            { name: 'role', label: 'Role', required: true },
            { name: 'company', label: 'Company', required: true },
            { name: 'location', label: 'Location' },
            { name: 'employmentType', label: 'Employment type' },
            { name: 'startDate', label: 'Start', type: 'date' },
            { name: 'endDate', label: 'End', type: 'date' },
          ]}
        />
      )}

      {tab === 2 && (
        <CrudSection<Project>
          title="Project" queryKey="projects" api={asCrud(projectsApi)}
          primary={(p) => p.name}
          secondary={(p) => [p.client, fmtRange(p.startDate, p.endDate)].filter(Boolean).join('  ·  ')}
          fields={[
            { name: 'name', label: 'Name', required: true },
            { name: 'client', label: 'Client' },
            { name: 'url', label: 'URL' },
            { name: 'startDate', label: 'Start', type: 'date' },
            { name: 'endDate', label: 'End', type: 'date' },
            { name: 'summary', label: 'Summary', type: 'multiline' },
          ]}
        />
      )}

      {tab === 3 && (
        <CrudSection<Education>
          title="Education" queryKey="education" api={asCrud(educationApi)}
          primary={(e) => e.school}
          secondary={(e) => [e.degree, e.field, fmtRange(e.startDate, e.endDate)].filter(Boolean).join('  ·  ')}
          fields={[
            { name: 'school', label: 'School', required: true },
            { name: 'degree', label: 'Degree' },
            { name: 'field', label: 'Field' },
            { name: 'startDate', label: 'Start', type: 'date' },
            { name: 'endDate', label: 'End', type: 'date' },
            { name: 'notes', label: 'Notes', type: 'multiline' },
          ]}
        />
      )}

      {tab === 4 && (
        <CrudSection<Skill>
          title="Skill" queryKey="skills" api={asCrud(skillsApi)}
          primary={(s) => s.name}
          secondary={(s) => [s.category, s.level].filter(Boolean).join('  ·  ')}
          fields={[
            { name: 'name', label: 'Name', required: true },
            { name: 'category', label: 'Category' },
            { name: 'level', label: 'Level' },
          ]}
        />
      )}

      {tab === 5 && (
        <CrudSection<ContentBlock>
          title="Bullet" queryKey="blocks" api={asCrud(blocksApi)}
          primary={(b) => b.text}
          secondary={(b) => b.type}
          toForm={(b) => ({ type: b.type, text: b.text })}
          fields={[
            {
              name: 'type', label: 'Type', type: 'select', required: true, options: [
                { value: 'Bullet', label: 'Bullet' },
                { value: 'Summary', label: 'Summary' },
                { value: 'Paragraph', label: 'Paragraph' },
                { value: 'Achievement', label: 'Achievement' },
              ],
            },
            { name: 'text', label: 'Text', type: 'multiline', required: true },
          ]}
        />
      )}

      {tab === 6 && (
        <CrudSection<Tag>
          title="Tag" queryKey="tags" api={asCrud(tagsApi)}
          primary={(t) => t.name}
          fields={[{ name: 'name', label: 'Name', required: true }]}
        />
      )}
    </Box>
  )
}
