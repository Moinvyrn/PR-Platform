import { Document, Page, View, Text, StyleSheet } from '@react-pdf/renderer'

/**
 * Publication report PDF template.
 *
 * Kept deliberately plain — final branding/colors/logo are still pending from
 * the client (per the handover doc), so this uses neutral black-on-white
 * rather than guessing at a palette that will be replaced.
 */

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 11, fontFamily: 'Helvetica', color: '#12161C' },
  title: { fontSize: 20, fontFamily: 'Helvetica-Bold', marginBottom: 4 },
  subtitle: { fontSize: 11, color: '#5B6472', marginBottom: 20 },
  section: { marginBottom: 20 },
  sectionTitle: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 8,
    paddingBottom: 4,
    borderBottom: '1pt solid #E2DFD9',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  label: { color: '#5B6472' },
  value: { fontFamily: 'Helvetica-Bold' },
  outletRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottom: '1pt solid #EEECE7',
  },
  outletName: { flex: 1 },
  outletUrl: { flex: 2, color: '#3B82F6' },
  footer: { position: 'absolute', bottom: 30, left: 40, right: 40, fontSize: 9, color: '#8C95A3' },
})

export type ReportOutlet = {
  name: string
  region: string | null
  status: string
  publishedUrl: string | null
}

export type PublicationReportData = {
  orderNumber: string
  customerName: string
  businessName: string | null
  packageName: string
  publicationTitle: string | null
  outlets: ReportOutlet[]
  generatedAt: Date
}

export function PublicationReportDocument({ data }: { data: PublicationReportData }) {
  const published = data.outlets.filter((o) => o.status === 'published')

  return (
    <Document
      title={`Publication Report — ${data.orderNumber}`}
      author="PR Platform"
    >
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Publication Report</Text>
        <Text style={styles.subtitle}>Order {data.orderNumber}</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Campaign summary</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Customer</Text>
            <Text style={styles.value}>
              {data.businessName ?? data.customerName}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Package</Text>
            <Text style={styles.value}>{data.packageName}</Text>
          </View>
          {data.publicationTitle && (
            <View style={styles.row}>
              <Text style={styles.label}>Story</Text>
              <Text style={styles.value}>{data.publicationTitle}</Text>
            </View>
          )}
          <View style={styles.row}>
            <Text style={styles.label}>Outlets published</Text>
            <Text style={styles.value}>
              {published.length} of {data.outlets.length}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Outlets</Text>
          {data.outlets.map((outlet, i) => (
            <View key={i} style={styles.outletRow}>
              <Text style={styles.outletName}>
                {outlet.name}
                {outlet.region ? ` (${outlet.region})` : ''}
              </Text>
              <Text style={styles.outletUrl}>
                {outlet.publishedUrl ?? outlet.status}
              </Text>
            </View>
          ))}
        </View>

        <Text style={styles.footer}>
          Generated {data.generatedAt.toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}{' '}
          — PR Platform
        </Text>
      </Page>
    </Document>
  )
}
