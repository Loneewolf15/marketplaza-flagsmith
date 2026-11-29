export interface TopEarner {
  id: string;
  name: string;
  allTimeEarnings: number;
  isCurrentUser?: boolean;
}

export interface RankedEarner extends TopEarner {
  rank: number;
}

export interface TopEarnersResult {
  rankedList: RankedEarner[];
  currentUserRank: number | null;
  currentUserEarner: RankedEarner | null;
  isCurrentUserRanked: boolean;
  currentUserEarnings: number;
}

// Seeded network earners representing active Marketplaza merchants, resellers, builders & affiliates who have earned > ₦0
export const SEEDED_TOP_EARNERS: TopEarner[] = [
  { id: 'te-1', name: 'Chinedu A.', allTimeEarnings: 4820500 },
  { id: 'te-2', name: 'David C.', allTimeEarnings: 3945200 },
  { id: 'te-3', name: 'Sarah A.', allTimeEarnings: 3210750 },
  { id: 'te-4', name: 'Michael E.', allTimeEarnings: 2874400 },
  { id: 'te-5', name: 'Blessing O.', allTimeEarnings: 2650000 },
  { id: 'te-6', name: 'Tunde B.', allTimeEarnings: 2430000 },
  { id: 'te-7', name: 'Ngozi K.', allTimeEarnings: 2195000 },
  { id: 'te-8', name: 'Ibrahim M.', allTimeEarnings: 1980000 },
  { id: 'te-9', name: 'Fatima D.', allTimeEarnings: 1840500 },
  { id: 'te-10', name: 'Kofi M.', allTimeEarnings: 1725000 },
  { id: 'te-11', name: 'Emmanuel O.', allTimeEarnings: 1610000 },
  { id: 'te-12', name: 'Chioma A.', allTimeEarnings: 1540000 },
  { id: 'te-13', name: 'Babajide A.', allTimeEarnings: 1475000 },
  { id: 'te-14', name: 'Grace N.', allTimeEarnings: 1390000 },
  { id: 'te-15', name: 'Emeka N.', allTimeEarnings: 1320000 },
  { id: 'te-16', name: 'Zainab U.', allTimeEarnings: 1265000 },
  { id: 'te-17', name: 'Chukwudi O.', allTimeEarnings: 1190000 },
  { id: 'te-18', name: 'Aisha Y.', allTimeEarnings: 1140000 },
  { id: 'te-19', name: 'Samuel O.', allTimeEarnings: 1085000 },
  { id: 'te-20', name: 'Precious I.', allTimeEarnings: 1030000 },
  { id: 'te-21', name: 'Obinna E.', allTimeEarnings: 975000 },
  { id: 'te-22', name: 'Halima S.', allTimeEarnings: 940000 },
  { id: 'te-23', name: 'Sunday O.', allTimeEarnings: 895000 },
  { id: 'te-24', name: 'Joy E.', allTimeEarnings: 860000 },
  { id: 'te-25', name: 'Abubakar K.', allTimeEarnings: 825000 },
  { id: 'te-26', name: 'Mercy A.', allTimeEarnings: 790000 },
  { id: 'te-27', name: 'Femi A.', allTimeEarnings: 760000 },
  { id: 'te-28', name: 'Kelechi U.', allTimeEarnings: 735000 },
  { id: 'te-29', name: 'Maryam B.', allTimeEarnings: 710000 },
  { id: 'te-30', name: 'Stanley N.', allTimeEarnings: 685000 },
  { id: 'te-31', name: 'Amaka J.', allTimeEarnings: 660000 },
  { id: 'te-32', name: 'Usman G.', allTimeEarnings: 635000 },
  { id: 'te-33', name: 'Faith D.', allTimeEarnings: 615000 },
  { id: 'te-34', name: 'Ifeanyi C.', allTimeEarnings: 590000 },
  { id: 'te-35', name: 'Hadiza M.', allTimeEarnings: 570000 },
  { id: 'te-36', name: 'Victor K.', allTimeEarnings: 545000 },
  { id: 'te-37', name: 'Rita O.', allTimeEarnings: 525000 },
  { id: 'te-38', name: 'Oluwaseun T.', allTimeEarnings: 505000 },
  { id: 'te-39', name: 'Chinwe M.', allTimeEarnings: 485000 },
  { id: 'te-40', name: 'Yakubu A.', allTimeEarnings: 468000 },
  { id: 'te-41', name: 'Bukola F.', allTimeEarnings: 450000 },
  { id: 'te-42', name: 'Nonso P.', allTimeEarnings: 435000 },
  { id: 'te-43', name: 'Amina S.', allTimeEarnings: 418000 },
  { id: 'te-44', name: 'Kingsley E.', allTimeEarnings: 402000 },
  { id: 'te-45', name: 'Patience B.', allTimeEarnings: 388000 },
  { id: 'te-46', name: 'Sadiq H.', allTimeEarnings: 374000 },
  { id: 'te-47', name: 'Uchechukwu D.', allTimeEarnings: 360000 },
  { id: 'te-48', name: 'Eunice N.', allTimeEarnings: 348000 },
  { id: 'te-49', name: 'Babatunde L.', allTimeEarnings: 335000 },
  { id: 'te-50', name: 'Jennifer O.', allTimeEarnings: 322000 },
  { id: 'te-51', name: 'Gabriel T.', allTimeEarnings: 310000 },
  { id: 'te-52', name: 'Hauwa L.', allTimeEarnings: 298000 },
  { id: 'te-53', name: 'Collins M.', allTimeEarnings: 286000 },
  { id: 'te-54', name: 'Esther C.', allTimeEarnings: 275000 },
  { id: 'te-55', name: 'Musa B.', allTimeEarnings: 264000 },
  { id: 'te-56', name: 'Chidinma R.', allTimeEarnings: 254000 },
  { id: 'te-57', name: 'Kayode J.', allTimeEarnings: 243000 },
  { id: 'te-58', name: 'Folake W.', allTimeEarnings: 233000 },
  { id: 'te-59', name: 'Ikenna B.', allTimeEarnings: 224000 },
  { id: 'te-60', name: 'Ruqayyah T.', allTimeEarnings: 215000 },
  { id: 'te-61', name: 'Solomon E.', allTimeEarnings: 206000 },
  { id: 'te-62', name: 'Anita G.', allTimeEarnings: 198000 },
  { id: 'te-63', name: 'Paul O.', allTimeEarnings: 190000 },
  { id: 'te-64', name: 'Zubaida A.', allTimeEarnings: 182000 },
  { id: 'te-65', name: 'Joshua K.', allTimeEarnings: 175000 },
  { id: 'te-66', name: 'Ogechi S.', allTimeEarnings: 168000 },
  { id: 'te-67', name: 'Farouk I.', allTimeEarnings: 161000 },
  { id: 'te-68', name: 'Loveth U.', allTimeEarnings: 154000 },
  { id: 'te-69', name: 'Timothy N.', allTimeEarnings: 147000 },
  { id: 'te-70', name: 'Habiba E.', allTimeEarnings: 140000 },
  { id: 'te-71', name: 'Kalu O.', allTimeEarnings: 134000 },
  { id: 'te-72', name: 'Yemisi A.', allTimeEarnings: 128000 },
  { id: 'te-73', name: 'Danladi V.', allTimeEarnings: 122000 },
  { id: 'te-74', name: 'Tochukwu P.', allTimeEarnings: 117000 },
  { id: 'te-75', name: 'Gloria M.', allTimeEarnings: 112000 },
  { id: 'te-76', name: 'Mustapha S.', allTimeEarnings: 107000 },
  { id: 'te-77', name: 'Peace E.', allTimeEarnings: 102000 },
  { id: 'te-78', name: 'Wale B.', allTimeEarnings: 97500 },
  { id: 'te-79', name: 'Khadijah R.', allTimeEarnings: 93000 },
  { id: 'te-80', name: 'Ezekiel D.', allTimeEarnings: 89000 },
  { id: 'te-81', name: 'Omotola K.', allTimeEarnings: 85000 },
  { id: 'te-82', name: 'Haruna J.', allTimeEarnings: 81500 },
  { id: 'te-83', name: 'Chigozie L.', allTimeEarnings: 78000 },
  { id: 'te-84', name: 'Victoria A.', allTimeEarnings: 74500 },
  { id: 'te-85', name: 'Nasir O.', allTimeEarnings: 71000 },
  { id: 'te-86', name: 'Bose T.', allTimeEarnings: 68000 },
  { id: 'te-87', name: 'Felix N.', allTimeEarnings: 65000 },
  { id: 'te-88', name: 'Amina G.', allTimeEarnings: 62000 },
  { id: 'te-89', name: 'Godwin C.', allTimeEarnings: 59500 },
  { id: 'te-90', name: 'Sandra E.', allTimeEarnings: 57000 },
  { id: 'te-91', name: 'Abiodun S.', allTimeEarnings: 54500 },
  { id: 'te-92', name: 'Jamila U.', allTimeEarnings: 52000 },
  { id: 'te-93', name: 'Chibueze F.', allTimeEarnings: 49800 },
  { id: 'te-94', name: 'Bilikisu M.', allTimeEarnings: 47500 },
  { id: 'te-95', name: 'Prosper H.', allTimeEarnings: 45400 },
  { id: 'te-96', name: 'Funmilayo B.', allTimeEarnings: 43200 },
  { id: 'te-97', name: 'Salisu K.', allTimeEarnings: 41200 },
  { id: 'te-98', name: 'Nkemdilim O.', allTimeEarnings: 39300 },
  { id: 'te-99', name: 'Bashir A.', allTimeEarnings: 37500 },
  { id: 'te-100', name: 'Goodness I.', allTimeEarnings: 35800 },
  { id: 'te-101', name: 'Opeyemi W.', allTimeEarnings: 34200 },
  { id: 'te-102', name: 'Suleiman D.', allTimeEarnings: 32600 },
  { id: 'te-103', name: 'Chizoba E.', allTimeEarnings: 31100 },
  { id: 'te-104', name: 'Kehinde O.', allTimeEarnings: 29700 },
  { id: 'te-105', name: 'Ahmed T.', allTimeEarnings: 28400 },
  { id: 'te-106', name: 'Perpetua N.', allTimeEarnings: 27100 },
  { id: 'te-107', name: 'Chukwuma K.', allTimeEarnings: 25900 },
  { id: 'te-108', name: 'Zainab L.', allTimeEarnings: 24700 },
  { id: 'te-109', name: 'Segun F.', allTimeEarnings: 23600 },
  { id: 'te-110', name: 'Maimuna C.', allTimeEarnings: 22500 },
  { id: 'te-111', name: 'Daniel P.', allTimeEarnings: 21500 },
  { id: 'te-112', name: 'Chioma E.', allTimeEarnings: 20500 },
  { id: 'te-113', name: 'Idris J.', allTimeEarnings: 19600 },
  { id: 'te-114', name: 'Gift M.', allTimeEarnings: 18700 },
  { id: 'te-115', name: 'Ayomide A.', allTimeEarnings: 17900 },
  { id: 'te-116', name: 'Fatima B.', allTimeEarnings: 17100 },
  { id: 'te-117', name: 'Chibuike S.', allTimeEarnings: 16300 },
  { id: 'te-118', name: 'Ronke O.', allTimeEarnings: 15600 },
  { id: 'te-119', name: 'Aliyu H.', allTimeEarnings: 14900 },
  { id: 'te-120', name: 'Ebere U.', allTimeEarnings: 14200 },
  { id: 'te-121', name: 'Moses B.', allTimeEarnings: 13600 },
  { id: 'te-122', name: 'Aishat N.', allTimeEarnings: 13000 },
  { id: 'te-123', name: 'Onyeka T.', allTimeEarnings: 12400 },
  { id: 'te-124', name: 'Tosin K.', allTimeEarnings: 11900 },
  { id: 'te-125', name: 'Sanusi G.', allTimeEarnings: 11400 },
  { id: 'te-126', name: 'Chinaza M.', allTimeEarnings: 10900 },
  { id: 'te-127', name: 'Gbenga D.', allTimeEarnings: 10400 },
  { id: 'te-128', name: 'Asmau L.', allTimeEarnings: 9950 },
  { id: 'te-129', name: 'Ekene C.', allTimeEarnings: 9520 },
  { id: 'te-130', name: 'Yetunde E.', allTimeEarnings: 9100 },
  { id: 'te-131', name: 'Garba S.', allTimeEarnings: 8700 },
  { id: 'te-132', name: 'Chisom P.', allTimeEarnings: 8320 },
  { id: 'te-133', name: 'Azeez O.', allTimeEarnings: 7950 },
  { id: 'te-134', name: 'Maryam A.', allTimeEarnings: 7600 },
  { id: 'te-135', name: 'Emeka T.', allTimeEarnings: 7250 },
  { id: 'te-136', name: 'Eniola V.', allTimeEarnings: 6920 },
  { id: 'te-137', name: 'Mahmud K.', allTimeEarnings: 6600 },
  { id: 'te-138', name: 'Ifeoma R.', allTimeEarnings: 6300 },
  { id: 'te-139', name: 'Kunle W.', allTimeEarnings: 6010 },
  { id: 'te-140', name: 'Safiya N.', allTimeEarnings: 5740 },
  { id: 'te-141', name: 'Somtochukwu D.', allTimeEarnings: 5480 },
  { id: 'te-142', name: 'Bukola Y.', allTimeEarnings: 5230 },
  { id: 'te-143', name: 'Shehu B.', allTimeEarnings: 4990 },
  { id: 'te-144', name: 'Oluwakemi G.', allTimeEarnings: 4760 },
  { id: 'te-145', name: 'Jide M.', allTimeEarnings: 4540 },
  { id: 'te-146', name: 'Hafsat F.', allTimeEarnings: 4330 },
  { id: 'te-147', name: 'Kester O.', allTimeEarnings: 4130 },
  { id: 'te-148', name: 'Nafisa T.', allTimeEarnings: 3940 },
  { id: 'te-149', name: 'Chukwuebuka A.', allTimeEarnings: 3760 },
  { id: 'te-150', name: 'Zinat K.', allTimeEarnings: 3590 },
  { id: 'te-151', name: 'Akinola S.', allTimeEarnings: 3420 },
  { id: 'te-152', name: 'Rabiu E.', allTimeEarnings: 3260 },
  { id: 'te-153', name: 'Nkechi H.', allTimeEarnings: 3110 },
  { id: 'te-154', name: 'Damilola U.', allTimeEarnings: 2970 },
  { id: 'te-155', name: 'Kabiru J.', allTimeEarnings: 2830 },
  { id: 'te-156', name: 'Chisomaga L.', allTimeEarnings: 2700 },
  { id: 'te-157', name: 'Bolanle C.', allTimeEarnings: 2570 },
  { id: 'te-158', name: 'Mansur P.', allTimeEarnings: 2450 },
  { id: 'te-159', name: 'Amarachi O.', allTimeEarnings: 2330 },
  { id: 'te-160', name: 'Oladimeji B.', allTimeEarnings: 2220 },
  { id: 'te-161', name: 'Ummi T.', allTimeEarnings: 2110 },
  { id: 'te-162', name: 'Chukwudera M.', allTimeEarnings: 2010 },
  { id: 'te-163', name: 'Toyin A.', allTimeEarnings: 1910 },
  { id: 'te-164', name: 'Zubairu K.', allTimeEarnings: 1820 },
  { id: 'te-165', name: 'Oluchi E.', allTimeEarnings: 1730 },
  { id: 'te-166', name: 'Bamidele N.', allTimeEarnings: 1650 },
  { id: 'te-167', name: 'Samira G.', allTimeEarnings: 1570 },
  { id: 'te-168', name: 'Lotanna W.', allTimeEarnings: 1490 },
  { id: 'te-169', name: 'Titilayo D.', allTimeEarnings: 1420 },
  { id: 'te-170', name: 'Hamza F.', allTimeEarnings: 1350 },
  { id: 'te-171', name: 'Ezinne B.', allTimeEarnings: 1280 },
  { id: 'te-172', name: 'Adewale S.', allTimeEarnings: 1220 },
  { id: 'te-173', name: 'Bilkisu J.', allTimeEarnings: 1160 },
  { id: 'te-174', name: 'Kamsiyochukwu R.', allTimeEarnings: 1100 },
  { id: 'te-175', name: 'Omowunmi K.', allTimeEarnings: 1050 },
  { id: 'te-176', name: 'Muhammed A.', allTimeEarnings: 990 },
  { id: 'te-177', name: 'Ngozika T.', allTimeEarnings: 940 },
  { id: 'te-178', name: 'Abayomi L.', allTimeEarnings: 890 },
  { id: 'te-179', name: 'Farida O.', allTimeEarnings: 840 },
  { id: 'te-180', name: 'Chimezie C.', allTimeEarnings: 790 },
  { id: 'te-181', name: 'Adeola M.', allTimeEarnings: 750 },
  { id: 'te-182', name: 'Danjuma G.', allTimeEarnings: 710 },
  { id: 'te-183', name: 'Chikaodi P.', allTimeEarnings: 670 },
  { id: 'te-184', name: 'Morayo H.', allTimeEarnings: 630 },
  { id: 'te-185', name: 'Sule E.', allTimeEarnings: 590 },
  { id: 'te-186', name: 'Ugochukwu N.', allTimeEarnings: 560 },
  { id: 'te-187', name: 'Ayomipo F.', allTimeEarnings: 530 },
  { id: 'te-188', name: 'Zubaidat K.', allTimeEarnings: 500 },
  { id: 'te-189', name: 'Tobechukwu A.', allTimeEarnings: 470 },
  { id: 'te-190', name: 'Folashade W.', allTimeEarnings: 440 },
  { id: 'te-191', name: 'Murtala B.', allTimeEarnings: 410 },
  { id: 'te-192', name: 'Chiamaka D.', allTimeEarnings: 390 },
  { id: 'te-193', name: 'Opeyemi G.', allTimeEarnings: 360 },
  { id: 'te-194', name: 'Jannat S.', allTimeEarnings: 340 },
  { id: 'te-195', name: 'Chidubem O.', allTimeEarnings: 320 },
  { id: 'te-196', name: 'Bisola T.', allTimeEarnings: 290 },
  { id: 'te-197', name: 'Aminu R.', allTimeEarnings: 270 },
  { id: 'te-198', name: 'Ogechukwu K.', allTimeEarnings: 250 },
  { id: 'te-199', name: 'Tijani M.', allTimeEarnings: 230 },
  { id: 'te-200', name: 'Olumide E.', allTimeEarnings: 210 },
  { id: 'te-201', name: 'Aishatu P.', allTimeEarnings: 190 },
  { id: 'te-202', name: 'Munachimso A.', allTimeEarnings: 170 },
  { id: 'te-203', name: 'Abisola N.', allTimeEarnings: 150 },
  { id: 'te-204', name: 'Tajudeen B.', allTimeEarnings: 130 },
  { id: 'te-205', name: 'Adaeze H.', allTimeEarnings: 110 }
];

/**
 * Builds the complete universal live Top Earners leaderboard.
 * 
 * STRICT ELIGIBILITY RULES:
 * 1. Only users with cumulative all-time Earnings Card earnings > ₦0 appear on the leaderboard.
 * 2. Users with ₦0 earnings must NOT appear on the leaderboard, receive a rank, or be counted in the leaderboard count.
 * 3. The current user is only ranked if their total cumulative Earnings Card earnings are > ₦0.
 * 4. Ranks are assigned sequentially 1, 2, 3... from highest to lowest all-time earnings among eligible users.
 */
export function getLiveTopEarners(
  currentUser: { name?: string; id?: string; email?: string } | null | undefined,
  currentUserTotalEarned: number
): TopEarnersResult {
  const currentUserName = currentUser?.name || 'You';
  const currentUserId = currentUser?.id || 'current_user';
  
  // Exclude current user from seeded data if there is an id match, and filter strictly for allTimeEarnings > 0
  // Other earners come only from the server leaderboard (TopEarnersTab); no seeded names are shown
  const eligibleOtherEarners: TopEarner[] = [];

  const isCurrentUserEligible = currentUserTotalEarned > 0;

  let combined: TopEarner[] = [...eligibleOtherEarners];

  // Only add the current user if they have legitimate cumulative all-time earnings > 0
  if (isCurrentUserEligible) {
    const currentUserEntry: TopEarner = {
      id: currentUserId,
      name: currentUserName,
      allTimeEarnings: currentUserTotalEarned,
      isCurrentUser: true
    };
    combined.push(currentUserEntry);
  }

  // Universal ranking: sort strictly by allTimeEarnings descending
  combined.sort((a, b) => b.allTimeEarnings - a.allTimeEarnings);

  let currentUserRank: number | null = null;
  let currentUserEarner: RankedEarner | null = null;

  const rankedList: RankedEarner[] = combined.map((item, index) => {
    const rank = index + 1;
    const rankedItem: RankedEarner = {
      ...item,
      rank
    };
    if (item.isCurrentUser) {
      currentUserRank = rank;
      currentUserEarner = rankedItem;
    }
    return rankedItem;
  });

  return {
    rankedList,
    currentUserRank,
    currentUserEarner,
    isCurrentUserRanked: currentUserRank !== null,
    currentUserEarnings: currentUserTotalEarned
  };
}
