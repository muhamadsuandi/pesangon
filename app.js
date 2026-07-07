document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const btnPkwtt = document.getElementById('btn-pkwtt');
  const btnPkwt = document.getElementById('btn-pkwt');
  const sectionPkwttReason = document.getElementById('section-pkwtt-reason');
  const sectionUangPisah = document.getElementById('section-uang-pisah');
  
  const startDateInput = document.getElementById('start-date');
  const endDateInput = document.getElementById('end-date');
  const basicSalaryInput = document.getElementById('basic-salary');
  const fixedAllowanceInput = document.getElementById('fixed-allowance');
  const terminationReasonSelect = document.getElementById('termination-reason');
  const remainingLeaveInput = document.getElementById('remaining-leave');
  const uangPisahInput = document.getElementById('uang-pisah');
  const returnCostInput = document.getElementById('return-cost');
  
  const form = document.getElementById('pesangon-form');
  const resultPlaceholder = document.getElementById('result-placeholder');
  const resultWrapper = document.getElementById('result-wrapper');
  
  const totalAmountText = document.getElementById('total-amount');
  const textMasaKerja = document.getElementById('text-masa-kerja');
  const upBaseText = document.getElementById('up-base');
  const upMultiplierText = document.getElementById('up-multiplier');
  const upTotalText = document.getElementById('up-total');
  
  const upmkBaseText = document.getElementById('upmk-base');
  const upmkMultiplierText = document.getElementById('upmk-multiplier');
  const upmkTotalText = document.getElementById('upmk-total');
  
  const uphTotalText = document.getElementById('uph-total');
  const uphSubtitleText = document.getElementById('uph-subtitle');
  
  const stepsList = document.getElementById('steps-list');
  const explanationTitle = document.getElementById('explanation-title');
  const itemUpmk = document.getElementById('item-upmk');
  const itemUp = document.getElementById('item-up');
  
  // State
  let employeeType = 'pkwtt'; // pkwtt or pkwt
  
  // Initialize default dates
  const today = new Date();
  const pastYear = new Date();
  pastYear.setFullYear(today.getFullYear() - 3); // Default 3 years service
  
  startDateInput.value = pastYear.toISOString().substring(0, 10);
  endDateInput.value = today.toISOString().substring(0, 10);

  // Toggle Employee Type
  btnPkwtt.addEventListener('click', () => {
    employeeType = 'pkwtt';
    btnPkwtt.classList.add('active');
    btnPkwt.classList.remove('active');
    sectionPkwttReason.classList.remove('hidden');
    sectionUangPisah.classList.remove('hidden');
    itemUp.classList.remove('hidden');
    itemUpmk.classList.remove('hidden');
    calculate();
  });
  
  btnPkwt.addEventListener('click', () => {
    employeeType = 'pkwt';
    btnPkwt.classList.add('active');
    btnPkwtt.classList.remove('active');
    sectionPkwttReason.classList.add('hidden');
    sectionUangPisah.classList.add('hidden');
    itemUp.classList.add('hidden');
    itemUpmk.classList.add('hidden');
    calculate();
  });
  
  // Formatting helpers
  function parseCurrency(str) {
    return parseFloat(str.replace(/[^\d]/g, '')) || 0;
  }

  function formatNumberWithDot(num) {
    return new Intl.NumberFormat('id-ID').format(num);
  }

  function formatRupiah(value) {
    return 'Rp ' + formatNumberWithDot(value);
  }

  // Live formatting for currency inputs
  const currencyInputs = [basicSalaryInput, fixedAllowanceInput, returnCostInput, uangPisahInput];
  currencyInputs.forEach(input => {
    input.addEventListener('input', (e) => {
      let cursorPosition = input.selectionStart;
      let originalLength = input.value.length;
      let cleanVal = input.value.replace(/[^\d]/g, '');
      
      if (cleanVal) {
        let formatted = formatNumberWithDot(parseInt(cleanVal));
        input.value = formatted;
        let newLength = formatted.length;
        cursorPosition = cursorPosition + (newLength - originalLength);
        input.setSelectionRange(cursorPosition, cursorPosition);
      } else {
        input.value = '';
      }
      calculate();
    });
  });

  // Input event listeners for live updates
  const inputs = [startDateInput, endDateInput, terminationReasonSelect, remainingLeaveInput];
  inputs.forEach(input => {
    input.addEventListener('input', calculate);
  });
  
  // Calculate exact years, months, days of service
  function getDurationOfService(start, end) {
    const startDate = new Date(start);
    const endDate = new Date(end);
    
    if (isNaN(startDate) || isNaN(endDate) || endDate < startDate) {
      return { years: 0, months: 0, days: 0, totalMonths: 0 };
    }
    
    let years = endDate.getFullYear() - startDate.getFullYear();
    let months = endDate.getMonth() - startDate.getMonth();
    let days = endDate.getDate() - startDate.getDate();
    
    if (days < 0) {
      months -= 1;
      // Get days in the previous month
      const prevMonth = new Date(endDate.getFullYear(), endDate.getMonth(), 0);
      days += prevMonth.getDate();
    }
    
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    
    const totalMonths = (years * 12) + months + (days >= 15 ? 0.5 : 0); // half-month approximation for PKWT
    const totalExactMonths = (years * 12) + months + (days / 30);
    
    return { years, months, days, totalMonths, totalExactMonths };
  }
  
  // Calculate Severance
  function calculate() {
    const startVal = startDateInput.value;
    const endVal = endDateInput.value;
    const basicSalary = parseCurrency(basicSalaryInput.value);
    const fixedAllowance = parseCurrency(fixedAllowanceInput.value);
    const upah = basicSalary + fixedAllowance;
    
    const duration = getDurationOfService(startVal, endVal);
    
    if (duration.years === 0 && duration.months === 0 && duration.days === 0) {
      resultPlaceholder.classList.remove('hidden');
      resultWrapper.style.display = 'none';
      return;
    }
    
    resultPlaceholder.classList.add('hidden');
    resultWrapper.style.display = 'block';
    
    textMasaKerja.innerText = `${duration.years} Tahun, ${duration.months} Bulan, ${duration.days} Hari`;
    
    stepsList.innerHTML = ''; // Reset steps
    
    if (employeeType === 'pkwt') {
      calculatePkwt(upah, duration);
    } else {
      calculatePkwtt(upah, duration);
    }
  }
  
  function calculatePkwt(upah, duration) {
    explanationTitle.innerText = "Langkah Perhitungan Pesangon PKWT";
    
    // Total months of service rounded
    const totalMonthsFraction = (duration.years * 12) + duration.months + (duration.days / 30);
    const kompensasi = (totalMonthsFraction / 12) * upah;
    
    totalAmountText.innerText = formatRupiah(kompensasi);
    uphTotalText.innerText = formatRupiah(kompensasi);
    uphSubtitleText.innerText = "Total Uang Pesangon PKWT";
    
    // Steps
    addStep(`Total Upah yang dihitung (Gaji Pokok + Tunjangan Tetap): <strong>${formatRupiah(upah)}</strong>`);
    addStep(`Masa kerja dihitung secara proporsional dalam bulan: <strong>${totalMonthsFraction.toFixed(2)} Bulan</strong>`);
    addStep(`Rumus Pesangon PKWT: <strong>(Masa Kerja / 12) × Upah</strong>`);
    addStep(`Pesangon PKWT: <strong>(${totalMonthsFraction.toFixed(2)} / 12) × ${formatRupiah(upah)} = ${formatRupiah(kompensasi)}</strong>`);
  }
  
  function calculatePkwtt(upah, duration) {
    explanationTitle.innerText = "Langkah Perhitungan Kompensasi PHK (PKWTT)";
    
    const reason = terminationReasonSelect.value;
    const remainingLeave = parseFloat(remainingLeaveInput.value) || 0;
    const customUangPisah = parseCurrency(uangPisahInput.value);
    const returnCost = parseCurrency(returnCostInput.value);
    
    // 1. Calculate Base Pesangon (UP)
    let baseUpMonths = 0;
    const yearsOfService = duration.years + (duration.months / 12);
    
    if (yearsOfService < 1) baseUpMonths = 1;
    else if (yearsOfService < 2) baseUpMonths = 2;
    else if (yearsOfService < 3) baseUpMonths = 3;
    else if (yearsOfService < 4) baseUpMonths = 4;
    else if (yearsOfService < 5) baseUpMonths = 5;
    else if (yearsOfService < 6) baseUpMonths = 6;
    else if (yearsOfService < 7) baseUpMonths = 7;
    else if (yearsOfService < 8) baseUpMonths = 8;
    else baseUpMonths = 9;
    
    const baseUpAmount = baseUpMonths * upah;
    
    // 2. Calculate Base UPMK
    let baseUpmkMonths = 0;
    if (yearsOfService >= 3 && yearsOfService < 6) baseUpmkMonths = 2;
    else if (yearsOfService >= 6 && yearsOfService < 9) baseUpmkMonths = 3;
    else if (yearsOfService >= 9 && yearsOfService < 12) baseUpmkMonths = 4;
    else if (yearsOfService >= 12 && yearsOfService < 15) baseUpmkMonths = 5;
    else if (yearsOfService >= 15 && yearsOfService < 18) baseUpmkMonths = 6;
    else if (yearsOfService >= 18 && yearsOfService < 21) baseUpmkMonths = 7;
    else if (yearsOfService >= 21 && yearsOfService < 24) baseUpmkMonths = 8;
    else if (yearsOfService >= 24) baseUpmkMonths = 10;
    
    const baseUpmkAmount = baseUpmkMonths * upah;
    
    // Multiplier Configuration based on Reason
    let upMultiplier = 1;
    let upmkMultiplier = 1;
    let reasonText = "";
    
    switch (reason) {
      case 'meninggal':
        upMultiplier = 2;
        upmkMultiplier = 1;
        reasonText = "Pekerja meninggal dunia (UP 2x, UPMK 1x)";
        break;
      case 'sakit_cacat':
        upMultiplier = 2;
        upmkMultiplier = 1;
        reasonText = "Pekerja sakit berkepanjangan/cacat kerja >= 12 bulan (UP 2x, UPMK 1x)";
        break;
      case 'pensiun':
        upMultiplier = 1.75;
        upmkMultiplier = 1;
        reasonText = "Pekerja memasuki usia pensiun (UP 1.75x, UPMK 1x)";
        break;
      case 'tutup_rugi_force_majeure':
        upMultiplier = 0.5;
        upmkMultiplier = 1;
        reasonText = "Perusahaan tutup akibat kerugian terus menerus / force majeure (UP 0.5x, UPMK 1x)";
        break;
      case 'tutup_tidak_rugi':
        upMultiplier = 1;
        upmkMultiplier = 1;
        reasonText = "Perusahaan tutup bukan karena rugi (UP 1x, UPMK 1x)";
        break;
      case 'merger_tolak_pekerja':
      case 'merger_tolak_pengusaha':
      case 'efisiensi_cegah':
        upMultiplier = 1;
        upmkMultiplier = 1;
        reasonText = "Efisiensi untuk mencegah rugi / Merger (UP 1x, UPMK 1x)";
        break;
      case 'merger_syarat_berubah':
      case 'efisiensi_rugi':
      case 'pailit':
      case 'pkpu_rugi':
      case 'pelanggaran_sp':
        upMultiplier = 0.5;
        upmkMultiplier = 1;
        reasonText = "Efisiensi karena rugi / Pailit / Pelanggaran SP (UP 0.5x, UPMK 1x)";
        break;
      case 'resign':
        upMultiplier = 0;
        upmkMultiplier = 0;
        reasonText = "Pekerja mengundurkan diri secara sukarela (UP 0x, UPMK 0x, hanya berhak atas UPH & Uang Pisah)";
        break;
      case 'mangkir':
        upMultiplier = 0;
        upmkMultiplier = 0;
        reasonText = "Pekerja mangkir 5 hari berturut-turut (UP 0x, UPMK 0x, hanya berhak atas UPH & Uang Pisah)";
        break;
      case 'perbuatan_buruk_pengusaha_terbukti':
        upMultiplier = 2;
        upmkMultiplier = 1;
        reasonText = "Pengusaha melakukan perbuatan buruk dan terbukti (UP 2x, UPMK 1x)";
        break;
      case 'perbuatan_buruk_pengusaha_tidak_terbukti':
        upMultiplier = 0;
        upmkMultiplier = 0;
        reasonText = "Pekerja mengajukan PHK karena perbuatan buruk pengusaha namun tidak terbukti (UP 0x, UPMK 0x)";
        break;
    }
    
    const finalUp = baseUpAmount * upMultiplier;
    const finalUpmk = baseUpmkAmount * upmkMultiplier;
    
    // Uang Penggantian Hak (UPH)
    // Cuti tahunan sisa: (sisa cuti / 25 hari kerja) * upah bulanan (asumsi standard hari kerja efektif)
    const leaveCompensation = remainingLeave > 0 ? (remainingLeave / 25) * upah : 0;
    const finalUph = leaveCompensation + returnCost + customUangPisah;
    
    const grandTotal = finalUp + finalUpmk + finalUph;
    
    // Update texts
    totalAmountText.innerText = formatRupiah(grandTotal);
    
    upBaseText.innerText = `${baseUpMonths} Bulan × ${formatRupiah(upah)} = ${formatRupiah(baseUpAmount)}`;
    upMultiplierText.innerText = `${upMultiplier}x (Alasan: ${reasonText})`;
    upTotalText.innerText = formatRupiah(finalUp);
    
    upmkBaseText.innerText = baseUpmkMonths > 0 ? `${baseUpmkMonths} Bulan × ${formatRupiah(upah)} = ${formatRupiah(baseUpmkAmount)}` : "Rp 0 (Masa kerja < 3 tahun)";
    upmkMultiplierText.innerText = `${upmkMultiplier}x`;
    upmkTotalText.innerText = formatRupiah(finalUpmk);
    
    uphTotalText.innerText = formatRupiah(finalUph);
    uphSubtitleText.innerText = `Cuti: ${formatRupiah(leaveCompensation)} | Mudik/Pulang: ${formatRupiah(returnCost)} | Uang Pisah: ${formatRupiah(customUangPisah)}`;
    
    // Render Step-by-Step
    addStep(`Total Upah yang dihitung (Gaji Pokok + Tunjangan Tetap): <strong>${formatRupiah(upah)}</strong>`);
    addStep(`Masa Kerja: <strong>${duration.years} Tahun, ${duration.months} Bulan, ${duration.days} Hari</strong> (Dibulatkan menjadi masa dasar pesangon: <strong>${baseUpMonths} bulan upah</strong>, dan dasar UPMK: <strong>${baseUpmkMonths} bulan upah</strong>)`);
    addStep(`Alasan PHK: <strong>${reasonText}</strong>`);
    
    if (upMultiplier > 0) {
      addStep(`Uang Pesangon (UP): <strong>${baseUpMonths} bulan × ${formatRupiah(upah)} × ${upMultiplier} = ${formatRupiah(finalUp)}</strong>`);
    } else {
      addStep(`Uang Pesangon (UP): <strong>Tidak berhak (UP 0) karena alasan PHK terkait</strong>`);
    }
    
    if (baseUpmkMonths > 0 && upmkMultiplier > 0) {
      addStep(`Uang Penghargaan Masa Kerja (UPMK): <strong>${baseUpmkMonths} bulan × ${formatRupiah(upah)} × ${upmkMultiplier} = ${formatRupiah(finalUpmk)}</strong>`);
    } else if (baseUpmkMonths === 0) {
      addStep(`Uang Penghargaan Masa Kerja (UPMK): <strong>Rp 0</strong> (Masa kerja kurang dari 3 tahun belum berhak atas UPMK)`);
    } else {
      addStep(`Uang Penghargaan Masa Kerja (UPMK): <strong>Tidak berhak (UPMK 0) karena alasan PHK terkait</strong>`);
    }
    
    let uphBreakdown = [];
    if (remainingLeave > 0) uphBreakdown.push(`Kompensasi Cuti (${remainingLeave} hari): ${formatRupiah(leaveCompensation)}`);
    if (returnCost > 0) uphBreakdown.push(`Biaya pulang/transportasi: ${formatRupiah(returnCost)}`);
    if (customUangPisah > 0) uphBreakdown.push(`Uang Pisah (kebijakan internal PP/PKB): ${formatRupiah(customUangPisah)}`);
    
    if (uphBreakdown.length > 0) {
      addStep(`Uang Penggantian Hak (UPH): <strong>${formatRupiah(finalUph)}</strong> (${uphBreakdown.join(', ')})`);
    } else {
      addStep(`Uang Penggantian Hak (UPH): <strong>Rp 0</strong> (Tidak ada sisa cuti atau biaya pulang diinput)`);
    }
    
    addStep(`Total Kompensasi Diterima Pekerja: <strong>UP + UPMK + UPH = ${formatRupiah(grandTotal)}</strong>`);
  }
  
  function addStep(htmlContent) {
    const li = document.createElement('li');
    li.className = 'step-item';
    li.innerHTML = htmlContent;
    stepsList.appendChild(li);
  }
  
  // Initial run
  calculate();
});
