import "server-only";
import React from "react";
import {
  Document,
  Page,
  View,
  Text,
  StyleSheet,
  Svg,
  Path,
  Circle,
  Line,
  renderToBuffer,
} from "@react-pdf/renderer";

const GOLD = "#D8A82D";
const BLUE = "#378ADD";

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#0a0a0a",
    padding: 0,
    fontFamily: "Helvetica",
  },
  bgLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  border: {
    margin: 24,
    borderWidth: 2,
    borderColor: GOLD,
    borderStyle: "solid",
    flex: 1,
    padding: 48,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  brand: {
    fontSize: 22,
    fontWeight: 700,
    color: "#ffffff",
    letterSpacing: 2,
    marginLeft: 10,
  },
  eyebrow: {
    fontSize: 11,
    color: GOLD,
    letterSpacing: 3,
    marginBottom: 8,
    textTransform: "uppercase",
  },
  title: {
    fontSize: 30,
    color: "#ffffff",
    fontWeight: 700,
    marginBottom: 24,
    textAlign: "center",
  },
  presentedTo: {
    fontSize: 11,
    color: "rgba(255,255,255,0.5)",
    marginBottom: 6,
    letterSpacing: 2,
    textTransform: "uppercase",
    textAlign: "center",
    width: "100%",
  },
  name: {
    fontSize: 26,
    color: "#ffffff",
    fontWeight: 700,
    marginBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(216,168,45,0.4)",
    paddingBottom: 10,
    width: "100%",
    textAlign: "center",
  },
  body: {
    fontSize: 12,
    color: "rgba(255,255,255,0.7)",
    textAlign: "center",
    lineHeight: 1.6,
    maxWidth: 430,
    marginBottom: 36,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 30,
  },
  footerCol: {
    flexDirection: "column",
    alignItems: "center",
    width: 170,
  },
  footerLabel: {
    fontSize: 9,
    color: "rgba(255,255,255,0.4)",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginTop: 4,
  },
  footerValue: {
    fontSize: 11,
    color: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.2)",
    paddingTop: 6,
    width: "100%",
    textAlign: "center",
  },
  signatureScript: {
    fontSize: 16,
    fontFamily: "Helvetica-Oblique",
    color: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.2)",
    paddingTop: 4,
    width: "100%",
    textAlign: "center",
  },
});

// A small geometric mark suggesting a jointed robot arm — two links and
// three joint circles — drawn natively in the PDF's vector space rather
// than relying on an emoji glyph, which the base Helvetica font can't
// render (this was the cause of the broken box in place of the logo).
function RobotArmLogo() {
  return (
    <Svg width={30} height={30} viewBox="0 0 30 30">
      <Circle
        cx={5}
        cy={25}
        r={2.5}
        stroke={GOLD}
        strokeWidth={1.5}
        fill="none"
      />
      <Line x1={5} y1={25} x2={14} y2={12} stroke={GOLD} strokeWidth={2} />
      <Circle
        cx={14}
        cy={12}
        r={2.2}
        stroke={BLUE}
        strokeWidth={1.5}
        fill="none"
      />
      <Line x1={14} y1={12} x2={25} y2={6} stroke={BLUE} strokeWidth={2} />
      <Circle
        cx={25}
        cy={6}
        r={2}
        stroke={GOLD}
        strokeWidth={1.5}
        fill="none"
      />
    </Svg>
  );
}

// Faint full-page background pattern — a scatter of joint circles connected
// by thin lines, echoing a kinematic chain / circuit board, kept at low
// opacity so it reads as texture rather than competing with the foreground.
function RoboticsBackground() {
  const nodes: [number, number][] = [
    [60, 60],
    [140, 90],
    [90, 160],
    [200, 50],
    [260, 120],
    [180, 220],
    [320, 180],
    [380, 90],
    [420, 240],
    [60, 300],
    [150, 320],
    [500, 60],
    [560, 160],
    [620, 100],
    [700, 220],
    [740, 320],
    [640, 350],
    [480, 340],
    [340, 300],
    [240, 380],
  ];
  const edges: [number, number][] = [
    [0, 1],
    [1, 2],
    [1, 3],
    [3, 4],
    [4, 6],
    [6, 7],
    [7, 12],
    [12, 13],
    [13, 14],
    [14, 15],
    [15, 16],
    [16, 17],
    [17, 18],
    [18, 5],
    [5, 2],
    [2, 9],
    [9, 10],
    [10, 18],
    [11, 12],
    [17, 19],
  ];
  return (
    <Svg width={794} height={468} viewBox="0 0 794 468" style={styles.bgLayer}>
      {edges.map(([a, b], i) => (
        <Line
          key={i}
          x1={nodes[a][0]}
          y1={nodes[a][1]}
          x2={nodes[b][0]}
          y2={nodes[b][1]}
          stroke="rgba(216,168,45,0.08)"
          strokeWidth={1}
        />
      ))}
      {nodes.map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={2.5} fill="rgba(55,138,221,0.12)" />
      ))}
    </Svg>
  );
}

export interface CertificateData {
  fullName: string;
  completionDate: string;
  certificateId: string;
}

function CertificateDocument({
  fullName,
  completionDate,
  certificateId,
}: CertificateData) {
  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <RoboticsBackground />
        <View style={styles.border}>
          <View style={styles.logoRow}>
            <RobotArmLogo />
            <Text style={styles.brand}>ROBOSIM</Text>
          </View>

          <Text style={styles.eyebrow}>Certificate of Completion</Text>
          <Text style={styles.title}>Robot Kinematics Curriculum</Text>

          <Text style={styles.presentedTo}>This certifies that</Text>
          <Text style={styles.name}>{fullName}</Text>

          <Text style={styles.body}>
            has successfully completed all 10 tutorials of the RoboSim robot
            kinematics curriculum — covering coordinate frames,
            Denavit-Hartenberg parameters, forward and inverse kinematics,
            workspace analysis, singularities, trajectory planning, dynamics,
            and sensor feedback — culminating in the design and benchmarking of
            a custom 6-DOF robot arm.
          </Text>

          <View style={styles.footerRow}>
            <View style={styles.footerCol}>
              <Text style={styles.footerValue}>{completionDate}</Text>
              <Text style={styles.footerLabel}>Date of Completion</Text>
            </View>
            <View style={styles.footerCol}>
              <Text style={styles.signatureScript}>RoboSim</Text>
              <Text style={styles.footerLabel}>Program Director</Text>
            </View>
            <View style={styles.footerCol}>
              <Text style={styles.footerValue}>{certificateId}</Text>
              <Text style={styles.footerLabel}>Certificate ID</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function renderCertificatePdf(
  data: CertificateData,
): Promise<Buffer> {
  return renderToBuffer(<CertificateDocument {...data} />);
}
