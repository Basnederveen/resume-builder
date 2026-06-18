import {
  Accordion, AccordionDetails, AccordionSummary, Box, Container, Stack, Typography,
} from '@mui/material'
import { ExpandMore } from '@mui/icons-material'

const faqs = [
  {
    q: 'Does the AI make things up?',
    a: 'No. The AI only ever rephrases facts that already exist in your career library. It never invents titles, dates, employers, or accomplishments — you stay in control of every claim.',
  },
  {
    q: 'How is this different from editing one resume file?',
    a: 'You maintain a single career library, then generate as many tailored variants as you need. Update a fact once and every variant can reflect it — no more copy-pasting between a dozen documents.',
  },
  {
    q: 'Can I customise wording for a specific job?',
    a: 'Yes. Each variant lets you toggle items in or out and override any individual line for that role, while your master library stays untouched.',
  },
  {
    q: 'What do I get when I export?',
    a: 'A clean PDF rendered exactly as shown in the preview, using the template you pick. It is recruiter- and ATS-friendly.',
  },
  {
    q: 'How much does it cost?',
    a: 'You can get started for free — no credit card required.',
  },
]

export default function Faq() {
  return (
    <Box id="faq" sx={{ py: { xs: 7, md: 11 }, bgcolor: 'background.paper' }}>
      <Container maxWidth="md">
        <Stack spacing={1.5} alignItems="center" textAlign="center" mb={{ xs: 4, md: 6 }}>
          <Typography variant="h2">Frequently asked questions</Typography>
        </Stack>
        <Stack spacing={1.5}>
          {faqs.map((f) => (
            <Accordion key={f.q} disableGutters elevation={0} sx={{ border: (t) => `1px solid ${t.palette.divider}`, borderRadius: 2, '&:before': { display: 'none' } }}>
              <AccordionSummary expandIcon={<ExpandMore />}>
                <Typography variant="h6">{f.q}</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Typography variant="body1" color="text.secondary">{f.a}</Typography>
              </AccordionDetails>
            </Accordion>
          ))}
        </Stack>
      </Container>
    </Box>
  )
}
