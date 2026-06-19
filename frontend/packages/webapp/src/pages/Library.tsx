import { useState } from 'react'
import { Box, Tab, Tabs } from '@mui/material'
import CrudSection from '../components/CrudSection'
import OwnerListSection from '../components/OwnerListSection'
import BulletsSection from '../components/BulletsSection'
import PageHeader from '../components/PageHeader'
import { profilesApi, skillsApi, tagsApi, type Crud } from '../lib/library'
import { ownerConfigs } from '../lib/ownerConfig'
import type { Profile, Skill, Tag } from '../lib/types'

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
        <Tab label="Profiles" /><Tab label="Experiences" /><Tab label="Projects" />
        <Tab label="Education" /><Tab label="Skills" /><Tab label="Bullets" /><Tab label="Tags" />
      </Tabs>

      {tab === 0 && (
        <CrudSection<Profile>
          title="Profile" queryKey="profiles" api={asCrud(profilesApi)}
          primary={(p) => `${p.label} — ${p.fullName}`}
          secondary={(p) => [p.headline, p.email].filter(Boolean).join('  ·  ')}
          toForm={(p) => ({ ...p, socialLinks: p.socialLinks ?? [] })}
          fields={[
            { name: 'label', label: 'Label (e.g. Professional)', required: true },
            { name: 'fullName', label: 'Full name', required: true },
            { name: 'headline', label: 'Headline', fullWidth: true },
            { name: 'email', label: 'Email' },
            { name: 'phone', label: 'Phone' },
            { name: 'location', label: 'Location' },
            { name: 'website', label: 'Website' },
            { name: 'photoUrl', label: 'Photo URL', fullWidth: true },
            { name: 'socialLinks', label: 'Social links', type: 'sociallinks', fullWidth: true },
          ]}
        />
      )}

      {tab === 1 && <OwnerListSection config={ownerConfigs.experiences} />}
      {tab === 2 && <OwnerListSection config={ownerConfigs.projects} />}
      {tab === 3 && <OwnerListSection config={ownerConfigs.education} />}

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

      {tab === 5 && <BulletsSection />}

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
