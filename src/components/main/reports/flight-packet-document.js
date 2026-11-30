import * as React from 'react';
import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

import { cellColumnWidth, rosterColumnWidth } from '@/components/main/reports/flight-packet-layout';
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
    paddingTop: 132,
    paddingBottom: 36,
    paddingHorizontal: 28,
    fontFamily: 'Helvetica',
    fontSize: 8,
  },
  cellPage: {
    paddingTop: 48,
    paddingBottom: 36,
    paddingHorizontal: 28,
    fontFamily: 'Helvetica',
    fontSize: 8,
  },
  fixedHeader: {
    position: 'absolute',
    top: 16,
    left: 28,
    right: 28,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  swatchBase: {
    width: 12,
    height: 12,
    marginRight: 6,
  },
  title: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 4,
  },
  metaLine: {
    marginBottom: 3,
    fontSize: 8,
  },
  writeLine: {
    marginBottom: 6,
    fontSize: 8,
    minHeight: 16,
  },
  banner: {
    fontFamily: 'Helvetica-Bold',
    marginBottom: 6,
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
  gap: {
    height: 6,
    marginVertical: 4,
  },
  crewBlock: {
    marginTop: 12,
    borderTopWidth: 0.5,
    borderTopColor: '#999999',
    paddingTop: 6,
  },
  crewRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },
});

function swatchStyle(colorName) {
  return COLOR_SWATCH[colorName] ?? COLOR_SWATCH.White;
}

function gridCellStyle(width, bold = false) {
  return {
    width,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: '#000000',
    padding: 2,
    fontSize: 8,
    ...(bold ? { fontFamily: 'Helvetica-Bold' } : {}),
  };
}

function rosterCellText(row, column) {
  const id = column.id;
  let value = row[id] ?? '';
  if (id === 'veteranLast' && row.mismatch === true) {
    const last = String(value).trim();
    if (last) {
      value = `${last} *`;
    }
  }
  return String(value);
}

function GridRow({ columns, getWidth, getText, bold = false }) {
  return (
    <View style={styles.tableRow}>
      {columns.map((column) => (
        <Text key={column.id} wrap style={gridCellStyle(getWidth(column.id), bold)}>
          {getText(column)}
        </Text>
      ))}
    </View>
  );
}

function RosterPage({ bus, showBanner, banner, isLastRosterPage }) {
  const { meta, dateLabel, rosterRows, crew, mismatchLegend } = bus;
  const rosterColumns = printableRosterColumns(bus.rosterColumns);

  return (
    <Page size="LETTER" orientation="landscape" style={styles.page}>
      <View fixed style={styles.fixedHeader}>
        <View style={styles.headerRow}>
          <View style={{ ...styles.swatchBase, ...swatchStyle(meta.color) }} />
          <Text style={styles.title}>
            {meta.flightName} · {meta.busLabel}
          </Text>
        </View>
        <Text style={styles.metaLine}>Date: {dateLabel}</Text>
        <Text style={styles.metaLine}>Captain: {meta.busCaptain || ''}</Text>
        <Text style={styles.metaLine}>Group: {meta.bus || ''}</Text>
        <Text style={styles.metaLine}>Color: {meta.color || ''} · Roll call</Text>
        <Text style={styles.writeLine}>Bus Driver Name:</Text>
        <Text style={styles.writeLine}>Return time:</Text>
        {showBanner && banner.length > 0
          ? banner.map((line) => (
              <Text key={line} style={styles.banner}>
                {line}
              </Text>
            ))
          : null}
        {mismatchLegend ? <Text style={styles.legend}>{mismatchLegend}</Text> : null}
        <GridRow
          columns={rosterColumns}
          getWidth={rosterColumnWidth}
          getText={(column) => column.label}
          bold
        />
      </View>
      {rosterRows.map((row, index) => {
        if (row.marker === 'gap') {
          return <View key={`gap-${index}`} style={styles.gap} />;
        }
        return (
          <GridRow
            key={`row-${index}`}
            columns={rosterColumns}
            getWidth={rosterColumnWidth}
            getText={(column) => rosterCellText(row, column)}
          />
        );
      })}
      {isLastRosterPage && crew?.rows?.length ? (
        <View style={styles.crewBlock}>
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
  const columns = cell.columns ?? [];

  return (
    <Page size="LETTER" orientation="landscape" style={styles.cellPage}>
      <View fixed style={styles.fixedHeader}>
        <Text style={styles.title}>
          {dateLabel} · {cellBusLabel}
        </Text>
        <GridRow
          columns={columns}
          getWidth={cellColumnWidth}
          getText={(column) => column.label}
          bold
        />
      </View>
      {(cell.rows ?? []).map((row, index) => (
        <GridRow
          key={`cell-${index}`}
          columns={columns}
          getWidth={cellColumnWidth}
          getText={(column) => String(row[column.id] ?? '')}
        />
      ))}
    </Page>
  );
}

/**
 * Landscape flight packet PDF built from buildFlightPacketModel output.
 */
export function FlightPacketDocument({ model }) {
  const { banner, buses } = model ?? { banner: [], buses: [] };
  let bannerShown = false;

  return (
    <Document>
      {buses.flatMap((bus) => {
        const showBanner = !bannerShown && banner.length > 0;
        if (showBanner) bannerShown = true;
        return [
          <RosterPage
            key={`${bus.meta?.bus}-roster`}
            bus={bus}
            showBanner={showBanner}
            banner={banner}
            isLastRosterPage
          />,
          <CellPage key={`${bus.meta?.bus}-cell`} bus={bus} />,
        ];
      })}
    </Document>
  );
}