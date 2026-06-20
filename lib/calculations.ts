// lib/calculations.ts

// =============================================
// CÔNG THỨC HỒI QUY ĐA BỘ (từ báo cáo Rev.02)
// =============================================
export function calculateRegressionPower(
    flowRate: number,      // MMSCMD
    suctionTemp: number,   // T1 (°C)
    suctionPress: number,  // P1 (barg)
    dischargeTemp: number, // T2 (°C)
    dischargePress: number,// P2 (barg)
    efficiency: number,    // E (%)
    asvOpening: number     // ASV (%)
  ): number {
    const m_kNm3h = flowRate * 41.6667; // Chuyển MMSCMD → kNm³/h
    const E = efficiency / 100;
  
    return (
      -476.706 +
      5.338 * suctionTemp -
      162.131 * suctionPress -
      0.205 * asvOpening +
      15.599 * dischargeTemp +
      107.020 * dischargePress +
      12.329 * m_kNm3h -
      201.462 * E
    );
  }
  
  // =============================================
  // CÔNG THỨC LÝ THUYẾT (Gas Conditioning)
  // =============================================
  export function calculateTheoreticalPower(
    flowRate: number,
    suctionTemp: number,
    suctionPress: number,
    dischargePress: number,
    efficiency: number
  ): number {
    const E = efficiency / 100;
    const T1_K = suctionTemp + 273.15;
    const P1_abs = suctionPress + 1.01325;
    const P2_abs = dischargePress + 1.01325;
  
    const deltaH = T1_K * 1.76 * (Math.pow(P2_abs / P1_abs, 0.21) - 1);
  
    // Chuyển lưu lượng sang kg/s (ước lượng theo MW ≈ 21.6)
    const massFlow_kg_s = (flowRate * 1e6 * 0.8716) / 86400;
  
    return (massFlow_kg_s * deltaH) / E;
  }