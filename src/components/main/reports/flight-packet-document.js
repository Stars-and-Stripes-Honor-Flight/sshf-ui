import * as React from 'react';
import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { buildColumnWidths } from '@/components/main/reports/flight-packet-layout';
import { printableRosterColumns } from '@/components/main/reports/flight-packet-model';

const COLOR_SWATCH = {
  Red: { backgroundColor: '#C8102E' },
  White: { backgroundColor: '#FFFFFF', border: '1pt solid #000000' },
  Blue: { backgroundColor: '#0033A0' },
  Green: { backgroundColor: '#00843D' },
  Gold: { backgroundColor: '#C4A35A' },
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 22,
    paddingBottom: 28,
    paddingHorizontal: 28,
    fontFamily: 'Helvetica',
    fontSize: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  swatchBase: {
    width: 12,
    height: 12,
    marginRight: 6,
  },
  title: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
  },
  infoGrid: {
    flexDirection: 'row',
    marginBottom: 6,
    justifyContent: 'space-between',
  },
  infoColumn: {
    width: '32%',
  },
  infoLine: {
    fontSize: 8,
    marginBottom: 2,
  },
  writeLine: {
    fontSize: 8,
    minHeight: 16,
    marginBottom: 2,
  },
  banner: {
    fontFamily: 'Helvetica-Bold',
    marginBottom: 4,
    fontSize: 9,
  },
  legend: {
    marginBottom: 4,
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
  },
  tableRow: {
    flexDirection: 'row',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    marginBottom: 0,
    paddingBottom: 2,
  },
  gap: {
    height: 6,
    marginVertical: 4,
  },
  crewBlock: {
    marginTop: 10,
    borderTopWidth: 0.5,
    borderTopColor: '#999999',
    paddingTop: 6,
  },
  crewRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  cellPageTitle: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 8,
  },
});

function swatchStyle(colorName) {
  return COLOR_SWATCH[colorName] ?? COLOR_SWATCH.White;
}

function gridCellStyle(width, { bold = false, header = false } = {}) {
  return {
    width,
    borderLeftWidth: 0.5,
    borderTopWidth: 0.5,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: '#000000',
    padding: 2,
    fontSize: header ? 6 : 8,
    ...(bold ? { fontFamily: 'Helvetica-Bold' } : {}),
  };
}

function isStopColumn(column) {
  return String(column?.id ?? '').startsWith('stop_');
}

/** Roster columns drawn in the PDF (Warning and tip/$ are omitted). */
function pdfRosterColumns(columns) {
  return printableRosterColumns(columns).filter(
    (column) => column.id !== 'tip' && column.label !== '$'
  );
}

function rosterCellText(row, column) {
  const id = column.id;
  let value = row[id] ?? '';
  if ((id === 'veteranLast' || id === 'guardianLast') && row.mismatch === true) {
    const last = String(value).trim();
    if (last) {
      value = `${last} *`;
    }
  }
  return String(value);
}

function WorksheetInfo({ meta, dateLabel }) {
  return (
    <View style={styles.infoGrid}>
      <View style={styles.infoColumn}>
        <Text style={styles.infoLine}>Date: {dateLabel}</Text>
        <Text style={styles.infoLine}>Group: {meta.bus || ''}</Text>
        <Text style={styles.writeLine}>Bus Driver Name:</Text>
      </View>
      <View style={styles.infoColumn}>
        <Text style={styles.infoLine}>Captain: {meta.busCaptain || ''}</Text>
        <Text style={styles.infoLine}>Color: {meta.color || ''} · Roll call</Text>
        <Text style={styles.writeLine}>Return time:</Text>
      </View>
    </View>
  );
}

function GridRow({ columns, getWidth, getText, header = false }) {
  return (
    <View style={styles.tableRow}>
      {columns.map((column) => (
        <Text key={column.id} wrap style={gridCellStyle(getWidth(column.id), { bold: header, header })}>
          {getText(column)}
        </Text>
      ))}
    </View>
  );
}

function ReturnTimeRow({ stopColumns, getWidth, leadingWidth }) {
  return (
    <View fixed style={styles.tableRow}>
      <View style={{ width: leadingWidth }} />
      {stopColumns.map((column, index) => (
        <Text key={column.id} wrap style={gridCellStyle(getWidth(column.id), { header: true })}>
          {index === 0 ? 'Return Time' : ''}
        </Text>
      ))}
    </View>
  );
}

function RosterPage({ bus, showBanner, banner }) {
  const { meta, dateLabel, rosterRows, crew, mismatchLegend } = bus;
  const rosterColumns = pdfRosterColumns(bus.rosterColumns);
  const stopColumns = rosterColumns.filter(isStopColumn);
  const columnWidth = buildColumnWidths(rosterColumns);
  const leadingWidth = rosterColumns
    .filter((column) => !isStopColumn(column))
    .reduce((sum, column) => sum + columnWidth(column.id), 0);

  return (
    <Page size="LETTER" orientation="landscape" style={styles.page}>
      <View fixed style={styles.titleRow}>
        <View style={{ ...styles.swatchBase, ...swatchStyle(meta.color) }} />
        <Text style={styles.title}>
          {meta.flightName} · {meta.busLabel}
        </Text>
      </View>
      <WorksheetInfo meta={meta} dateLabel={dateLabel} />
      {showBanner && banner.length > 0
        ? banner.map((line) => (
            <Text key={line} style={styles.banner}>
              {line}
            </Text>
          ))
        : null}
      {mismatchLegend ? <Text style={styles.legend}>{mismatchLegend}</Text> : null}
      {stopColumns.length > 0 ? (
        <ReturnTimeRow stopColumns={stopColumns} getWidth={columnWidth} leadingWidth={leadingWidth} />
      ) : null}
      <View fixed style={styles.tableHeaderRow}>
        {rosterColumns.map((column) => (
          <Text key={column.id} style={gridCellStyle(columnWidth(column.id), { bold: true, header: true })}>
            {column.label}
          </Text>
        ))}
      </View>
      {rosterRows.map((row, index) => {
        if (row.marker === 'gap') {
          return <View key={`gap-${index}`} style={styles.gap} />;
        }
        return (
          <GridRow
            key={`row-${index}`}
            columns={rosterColumns}
            getWidth={columnWidth}
            getText={(column) => rosterCellText(row, column)}
          />
        );
      })}
      {crew?.rows?.length ? (
        <View style={styles.crewBlock} wrap={false}>
          {crew.rows.map((crewRow, idx) => (
            <View key={idx} style={styles.crewRow}>
              <Text>
                {crewRow.position} — {crewRow.first} {crewRow.last}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Page>
  );
}

function CellPage({ bus }) {
  const { dateLabel, cellBusLabel, cell } = bus;
  const columns = cell?.columns ?? [];
  const rows = cell?.rows ?? [];
  if (columns.length === 0 || rows.length === 0) {
    return null;
  }
  const columnWidth = buildColumnWidths(columns, (id) => {
    if (id === 'seat') return 28;
    if (id === 'last' || id === 'guardian_last') return 64;
    if (id === 'first' || id === 'guardian_first') return 52;
    if (id === 'cell' || id === 'cellPhone') return 72;
    if (id === 'notes') return 90;
    return 48;
  });

  return (
    <Page size="LETTER" orientation="landscape" style={styles.page}>
      <Text style={styles.cellPageTitle}>
        {dateLabel} · {cellBusLabel}
      </Text>
      <View fixed style={styles.tableHeaderRow}>
        {columns.map((column) => (
          <Text key={column.id} style={gridCellStyle(columnWidth(column.id), { bold: true, header: true })}>
            {column.label}
          </Text>
        ))}
      </View>
      {rows.map((row, index) => (
        <GridRow
          key={`cell-${index}`}
          columns={columns}
          getWidth={columnWidth}
          getText={(column) => String(row[column.id] ?? '')}
        />
      ))}
    </Page>
  );
}

function flightPacketDocumentTitle(model) {
  const flightName = model?.buses?.[0]?.meta?.flightName;
  const trimmed = String(flightName ?? '').trim();
  if (!trimmed) {
    return 'Flight packet';
  }
  return `${trimmed} flight packet`;
}

/**
 * Landscape flight packet PDF built from buildFlightPacketModel output.
 */
export function FlightPacketDocument({ model }) {
  const { banner, buses } = model ?? { banner: [], buses: [] };
  let bannerShown = false;

  return (
    <Document title={flightPacketDocumentTitle(model)}>
      {buses.flatMap((bus) => {
        const showBanner = !bannerShown && banner.length > 0;
        if (showBanner) bannerShown = true;
        const cellColumns = bus.cell?.columns ?? [];
        const cellRows = bus.cell?.rows ?? [];
        const includeCellPage = cellColumns.length > 0 && cellRows.length > 0;
        return [
          <RosterPage
            key={`${bus.meta?.bus}-roster`}
            bus={bus}
            showBanner={showBanner}
            banner={banner}
          />,
          ...(includeCellPage ? [<CellPage key={`${bus.meta?.bus}-cell`} bus={bus} />] : []),
        ];
      })}
    </Document>
  );
}