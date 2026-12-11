/*
 * « Hisn al-Muslim » (La Citadelle du musulman) : sélection d'invocations du quotidien, classées
 * par situation. Ce n'est PAS le recueil complet : il compte plus de 250 invocations, à ajouter
 * progressivement. Textes issus des recueils classiques ; à faire relire par une personne
 * qualifiée (voyelles, traduction, authenticité) avant toute diffusion large.
 */

import type { Reward } from '@/types';

export interface CitadelleDua {
  id: string;
  title: string;
  arabic: string;
  phonetic: string;
  french: string;
  source: string;
  /** Mérite rapporté, s'il y en a un. */
  reward?: Reward;
  /** Nombre de récitations recommandé, s'il y en a un. */
  count?: number;
}

export interface CitadelleCategory {
  id: string;
  title: string;
  duas: CitadelleDua[];
}

export const CITADELLE: CitadelleCategory[] = [
  {
    id: 'sommeil',
    title: 'Sommeil et réveil',
    duas: [
      {
        id: 'amana-rassoul',
        title: 'Amana Rassoul (Coran 2:285-286)',
        arabic:
          'آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِّن رُّسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ ۝ لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنتَ مَوْلَانَا فَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ',
        phonetic:
          "Amanar-rasulu bima unzila ilayhi min Rabbihi wal-mu'minun. Kullun amana billahi wa mala'ikatihi wa kutubihi wa rusulih, la nufarriqu bayna ahadin min rusulih. Wa qalu sami'na wa ata'na, ghufranaka Rabbana wa ilaykal-masir. La yukallifullahu nafsan illa wus'aha, laha ma kasabat wa 'alayha maktasabat. Rabbana la tu'akhidhna in nasina aw akhta'na. Rabbana wa la tahmil 'alayna isran kama hamaltahu 'alal-ladhina min qablina. Rabbana wa la tuhammilna ma la taqata lana bih. Wa'fu 'anna, waghfir lana, warhamna. Anta mawlana fansurna 'alal-qawmil-kafirin.",
        french:
          "Le Messager a cru en ce qui lui a été révélé de la part de son Seigneur, et les croyants aussi. Tous ont cru en Allah, en Ses anges, en Ses livres et en Ses messagers : « Nous ne faisons aucune distinction entre Ses messagers. » Et ils ont dit : « Nous avons entendu et nous avons obéi. Pardonne-nous, notre Seigneur, et c'est vers Toi que sera le retour. » Allah n'impose à aucune âme une charge supérieure à sa capacité : elle aura ce qu'elle a acquis et subira ce qu'elle a acquis. « Notre Seigneur, ne nous châtie pas si nous oublions ou commettons une erreur. Notre Seigneur, ne nous charge pas d'un fardeau comme Tu en as chargé ceux qui nous ont précédés. Notre Seigneur, ne nous impose pas ce que nous ne pouvons supporter. Efface nos fautes, pardonne-nous et fais-nous miséricorde. Tu es notre Maître : donne-nous la victoire sur le peuple des mécréants. » (traduction du sens)",
        source: "Coran 2:285-286 ; Al-Boukhari 5009, Mouslim 807 (celui qui les récite la nuit, elles lui suffiront)",
        reward: { text: "Celui qui les récite la nuit, elles lui suffisent.", source: "al-Bukhari 5009, Muslim 807" },
        count: 1,
      },
      {
        id: 'avant-dormir',
        title: 'Avant de dormir',
        arabic: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
        phonetic: "Bismika Allahumma amutu wa ahya.",
        french: "C'est en Ton nom, ô Allah, que je meurs et que je vis.",
        source: 'Al-Boukhari 6324',
      },
      {
        id: 'au-reveil',
        title: 'Au réveil',
        arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
        phonetic: "Alhamdu lillahil-ladhi ahyana ba'da ma amatana wa ilayhin-nushur.",
        french: "Louange à Allah qui nous a rendu la vie après nous avoir fait mourir, et c'est vers Lui que sera la résurrection.",
        source: 'Al-Boukhari 6312',
      },
    ],
  },
  {
    id: 'maison',
    title: 'Maison et déplacements',
    duas: [
      {
        id: 'sortir-maison',
        title: 'En sortant de la maison',
        arabic: 'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
        phonetic: "Bismillah, tawakkaltu 'alallah, wa la hawla wa la quwwata illa billah.",
        french: "Au nom d'Allah, je m'en remets à Allah. Il n'y a de force ni de puissance qu'en Allah.",
        source: 'Abou Daoud 5095, At-Tirmidhi 3426',
        reward: { text: "On lui dit : « Tu es guidé, tu es suffi et tu es protégé », et le diable s'éloigne de lui.", source: "Abu Dawud 5095, at-Tirmidhi 3426" },
      },
      {
        id: 'voyage',
        title: 'En montant dans un véhicule (voyage)',
        arabic: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ، وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ',
        phonetic: "Subhanal-ladhi sakhkhara lana hadha wa ma kunna lahu muqrinin, wa inna ila Rabbina lamunqalibun.",
        french: "Gloire à Celui qui nous a soumis cela alors que nous n'étions pas capables de le dominer, et c'est vers notre Seigneur que nous retournerons.",
        source: 'Coran 43:13-14 ; Mouslim 1342',
      },
    ],
  },
  {
    id: 'purete',
    title: 'Toilettes et mosquée',
    duas: [
      {
        id: 'toilettes-entrer',
        title: 'En entrant aux toilettes',
        arabic: 'بِسْمِ اللَّهِ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ',
        phonetic: "Bismillah. Allahumma inni a'udhu bika minal-khubuthi wal-khaba'ith.",
        french: "Au nom d'Allah. Ô Allah, je cherche refuge auprès de Toi contre les démons mâles et femelles.",
        source: 'Al-Boukhari 142 ; Mouslim 375',
      },
      {
        id: 'toilettes-sortir',
        title: 'En sortant des toilettes',
        arabic: 'غُفْرَانَكَ',
        phonetic: "Ghufranaka.",
        french: "Je Te demande pardon.",
        source: 'Abou Daoud 30, At-Tirmidhi 7',
      },
      {
        id: 'mosquee-entrer',
        title: 'En entrant à la mosquée',
        arabic: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ',
        phonetic: "Allahummaf-tah li abwaba rahmatik.",
        french: "Ô Allah, ouvre-moi les portes de Ta miséricorde.",
        source: 'Mouslim 713',
      },
      {
        id: 'mosquee-sortir',
        title: 'En sortant de la mosquée',
        arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ',
        phonetic: "Allahumma inni as'aluka min fadlik.",
        french: "Ô Allah, je Te demande de Ta grâce.",
        source: 'Mouslim 713',
      },
    ],
  },
  {
    id: 'repas',
    title: 'Repas',
    duas: [
      {
        id: 'avant-repas',
        title: 'Avant de manger',
        arabic: 'بِسْمِ اللَّهِ',
        phonetic: "Bismillah.",
        french: "Au nom d'Allah.",
        source: 'Abou Daoud 3767, At-Tirmidhi 1858',
      },
      {
        id: 'apres-repas',
        title: 'Après avoir mangé',
        arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ',
        phonetic: "Alhamdu lillahil-ladhi at'amani hadha wa razaqanihi min ghayri hawlin minni wa la quwwah.",
        french: "Louange à Allah qui m'a nourri de cela et me l'a accordé sans force ni puissance de ma part.",
        source: 'Abou Daoud 4023, At-Tirmidhi 3458',
        reward: { text: "Ses péchés passés lui sont pardonnés (hadith jugé bon).", source: "Abu Dawud 4023, at-Tirmidhi 3458" },
      },
    ],
  },
  {
    id: 'situations',
    title: 'Situations diverses',
    duas: [
      {
        id: 'eternuement',
        title: 'Après un éternuement',
        arabic: 'الْحَمْدُ لِلَّهِ',
        phonetic: "Alhamdulillah.",
        french: "Louange à Allah. (On répond à celui qui l'a dit : « Yarhamukallah », qu'Allah te fasse miséricorde.)",
        source: 'Al-Boukhari 6224',
      },
      {
        id: 'pluie',
        title: 'Quand il pleut',
        arabic: 'اللَّهُمَّ صَيِّبًا نَافِعًا',
        phonetic: "Allahumma sayyiban nafi'an.",
        french: "Ô Allah, fais-en une pluie bénéfique.",
        source: 'Al-Boukhari 1032',
      },
      {
        id: 'difficulte',
        title: 'Face à une difficulté',
        arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
        phonetic: "Hasbunallahu wa ni'mal-wakil.",
        french: "Allah nous suffit, et quel excellent garant !",
        source: 'Coran 3:173 ; Al-Boukhari 4563',
      },
      {
        id: 'ici-bas-au-dela',
        title: 'Le bien ici-bas et dans l\'au-delà',
        arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
        phonetic: "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar.",
        french: "Notre Seigneur, accorde-nous une belle part ici-bas et une belle part dans l'au-delà, et protège-nous du châtiment du Feu.",
        source: 'Coran 2:201 ; Al-Boukhari 4522',
      },
    ],
  },
  // Invocations des prophètes : texte coranique (édition « quran-simple » d'alquran.cloud), seulement
  // la partie invocation du verset. Traductions du sens.
  {
    id: 'naissance',
    title: 'Grossesse, naissance et baptême (aqiqa)',
    duas: [
      {
        id: 'enfant-zakariya',
        title: 'Pour avoir une descendance pieuse (Zakariya)',
        arabic: 'رَبِّ هَبْ لِي مِن لَّدُنكَ ذُرِّيَّةً طَيِّبَةً ۖ إِنَّكَ سَمِيعُ الدُّعَاءِ',
        phonetic: "Rabbi hab li min ladunka dhurriyyatan tayyibah, innaka sami'ud-du'a'.",
        french: "Seigneur, accorde-moi de Ta part une descendance bonne. Tu es Celui qui entend bien la prière. (traduction du sens)",
        source: 'Coran 3:38',
      },
      {
        id: 'enfant-ibrahim',
        title: 'Pour avoir un enfant vertueux (Ibrahim)',
        arabic: 'رَبِّ هَبْ لِي مِنَ الصَّالِحِينَ',
        phonetic: 'Rabbi hab li minas-salihin.',
        french: "Seigneur, fais-moi don d'un enfant d'entre les vertueux. (traduction du sens)",
        source: 'Coran 37:100',
      },
      {
        id: 'enfant-qurrata-ayun',
        title: 'Pour que conjoint et enfants soient une joie',
        arabic: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
        phonetic: "Rabbana hab lana min azwajina wa dhurriyyatina qurrata a'yun, waj'alna lil-muttaqina imama.",
        french:
          "Notre Seigneur, donne-nous, en nos épouses et nos descendants, la joie des yeux, et fais de nous un guide pour les pieux. (traduction du sens)",
        source: 'Coran 25:74',
      },
      {
        id: 'enfant-epoux',
        title: 'Pour protéger un futur enfant (entre époux)',
        arabic: 'بِسْمِ اللَّهِ، اللَّهُمَّ جَنِّبْنَا الشَّيْطَانَ، وَجَنِّبِ الشَّيْطَانَ مَا رَزَقْتَنَا',
        phonetic: "Bismillah, Allahumma jannibnash-shaytan, wa jannibish-shaytana ma razaqtana.",
        french:
          "Au nom d'Allah. Ô Allah, éloigne de nous le diable, et éloigne le diable de ce que Tu nous accordes (comme enfant).",
        source: 'Al-Boukhari 141, Mouslim 1434 (à dire avant le rapport conjugal)',
        reward: { text: "Si un enfant leur est destiné, le diable ne lui nuira jamais.", source: 'al-Bukhari 141, Muslim 1434' },
      },
      {
        id: 'grossesse-imran',
        title: "Femme enceinte : confier l'enfant à Allah (l'épouse d'Imran)",
        arabic: 'رَبِّ إِنِّي نَذَرْتُ لَكَ مَا فِي بَطْنِي مُحَرَّرًا فَتَقَبَّلْ مِنِّي ۖ إِنَّكَ أَنتَ السَّمِيعُ الْعَلِيمُ',
        phonetic: "Rabbi inni nadhartu laka ma fi batni muharraran, fataqabbal minni, innaka antas-Sami'ul-'Alim.",
        french:
          "Seigneur, je T'ai voué ce qui est dans mon ventre, consacré à Ton service. Accepte-le de ma part : c'est Toi l'Audient, l'Omniscient. (traduction du sens)",
        source: "Coran 3:35 (invocation de la mère de Maryam pendant sa grossesse)",
      },
      {
        id: 'grossesse-enfant-sain',
        title: 'Femme enceinte : demander un enfant sain',
        arabic: 'لَئِنْ آتَيْتَنَا صَالِحًا لَّنَكُونَنَّ مِنَ الشَّاكِرِينَ',
        phonetic: "La'in ataytana salihan lanakunanna minash-shakirin.",
        french: "Si Tu nous donnes un enfant sain et bon, nous serons certes parmi les reconnaissants. (traduction du sens)",
        source: 'Coran 7:189 (le couple invoque quand la grossesse devient lourde)',
      },
      {
        id: 'accouchement-facilite',
        title: "Pour un accouchement facile",
        arabic: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا',
        phonetic: "Allahumma la sahla illa ma ja'altahu sahla, wa anta taj'alul-hazna idha shi'ta sahla.",
        french: "Ô Allah, rien n'est facile sauf ce que Tu rends facile, et Tu rends facile la difficulté quand Tu le veux.",
        source: 'Ibn Hibban 974 (invocation pour toute difficulté)',
      },
      {
        id: 'accouchement-detresse',
        title: "Pendant le travail : dans l'angoisse",
        arabic:
          'اللَّهُمَّ رَحْمَتَكَ أَرْجُو، فَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ، وَأَصْلِحْ لِي شَأْنِي كُلَّهُ، لَا إِلَٰهَ إِلَّا أَنْتَ',
        phonetic: "Allahumma rahmataka arju, fala takilni ila nafsi tarfata 'ayn, wa aslih li sha'ni kullah, la ilaha illa ant.",
        french:
          "Ô Allah, c'est Ta miséricorde que j'espère : ne m'abandonne pas à moi-même, ne serait-ce qu'un clin d'œil, et arrange toutes mes affaires. Il n'y a de divinité que Toi.",
        source: "Abou Daoud 5090 (invocation de celui qui est dans l'angoisse)",
      },
      {
        id: 'naissance-adhan',
        title: "À la naissance : l'appel à la prière dans l'oreille",
        arabic:
          'اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ، أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ، أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ، أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ، أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ، حَيَّ عَلَى الصَّلَاةِ، حَيَّ عَلَى الصَّلَاةِ، حَيَّ عَلَى الْفَلَاحِ، حَيَّ عَلَى الْفَلَاحِ، اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ، لَا إِلَٰهَ إِلَّا اللَّهُ',
        phonetic:
          "Allahu akbar, Allahu akbar (x2). Ash-hadu an la ilaha illallah (x2). Ash-hadu anna Muhammadan rasulullah (x2). Hayya 'alas-salah (x2). Hayya 'alal-falah (x2). Allahu akbar, Allahu akbar. La ilaha illallah.",
        french:
          "Allah est le plus grand. J'atteste qu'il n'y a de divinité qu'Allah. J'atteste que Muhammad est le Messager d'Allah. Venez à la prière. Venez à la réussite. Allah est le plus grand. Il n'y a de divinité qu'Allah. (Dit doucement dans l'oreille droite du nouveau-né.)",
        source:
          "Abou Daoud 5105, At-Tirmidhi 1514 (le Prophète ﷺ le fit pour al-Hassan) ; chaîne jugée faible par plusieurs savants, pratique répandue",
      },
      {
        id: 'naissance-protection',
        title: 'Protéger le nouveau-né',
        arabic: 'أُعِيذُكَ بِكَلِمَاتِ اللَّهِ التَّامَّةِ، مِنْ كُلِّ شَيْطَانٍ وَهَامَّةٍ، وَمِنْ كُلِّ عَيْنٍ لَامَّةٍ',
        phonetic: "U'idhuka bikalimatillahit-tammah, min kulli shaytanin wa hammah, wa min kulli 'aynin lammah.",
        french:
          "Je te place sous la protection des paroles parfaites d'Allah contre tout diable, toute bête nuisible et tout mauvais œil. (Pour une fille : « U'idhuki ».)",
        source: 'Al-Boukhari 3371 (le Prophète ﷺ protégeait ainsi al-Hassan et al-Houssayn)',
      },
      {
        id: 'naissance-imran-protection',
        title: "Placer l'enfant sous la protection d'Allah",
        arabic: 'وَإِنِّي أُعِيذُهَا بِكَ وَذُرِّيَّتَهَا مِنَ الشَّيْطَانِ الرَّجِيمِ',
        phonetic: "Wa inni u'idhuha bika wa dhurriyyataha minash-shaytanir-rajim.",
        french:
          "Je la place, elle et sa descendance, sous Ta protection contre le diable banni. (Paroles de la mère de Maryam à sa naissance ; traduction du sens.)",
        source: 'Coran 3:36',
      },
      {
        id: 'naissance-felicitations',
        title: 'Féliciter les parents',
        arabic: 'بَارَكَ اللَّهُ لَكَ فِي الْمَوْهُوبِ لَكَ، وَشَكَرْتَ الْوَاهِبَ، وَبَلَغَ أَشُدَّهُ، وَرُزِقْتَ بِرَّهُ',
        phonetic: "Barakallahu laka fil-mawhubi lak, wa shakartal-wahib, wa balagha ashuddah, wa ruziqta birrah.",
        french:
          "Qu'Allah te bénisse dans l'enfant qui t'a été donné. Puisses-tu remercier Celui qui l'a donné, qu'il atteigne la maturité et que tu reçoives sa bonté envers toi.",
        source: "Parole d'al-Hassan al-Basri, citée dans la Citadelle du musulman (ce n'est pas un hadith)",
      },
      {
        id: 'naissance-felicitations-reponse',
        title: 'Réponse des parents aux félicitations',
        arabic: 'بَارَكَ اللَّهُ لَكَ وَبَارَكَ عَلَيْكَ، وَجَزَاكَ اللَّهُ خَيْرًا، وَرَزَقَكَ اللَّهُ مِثْلَهُ، وَأَجْزَلَ ثَوَابَكَ',
        phonetic: "Barakallahu laka wa baraka 'alayk, wa jazakallahu khayra, wa razaqakallahu mithlah, wa ajzala thawabak.",
        french:
          "Qu'Allah te bénisse et répande Sa bénédiction sur toi, qu'Il te récompense en bien, qu'Il t'accorde la même chose et multiplie ta récompense.",
        source: "An-Nawawi, Al-Adhkar ; citée dans la Citadelle du musulman",
      },
      {
        id: 'aqiqa-sacrifice',
        title: "Baptême : au sacrifice de l'aqiqa (7e jour)",
        arabic: 'بِسْمِ اللَّهِ وَاللَّهُ أَكْبَرُ، اللَّهُمَّ مِنْكَ وَلَكَ، هَذِهِ عَقِيقَةُ فُلَانٍ',
        phonetic: "Bismillahi wallahu akbar, Allahumma minka wa lak, hadhihi 'aqiqatu (prénom de l'enfant).",
        french:
          "Au nom d'Allah, et Allah est le plus grand. Ô Allah, (ce sacrifice) vient de Toi et est pour Toi. Ceci est l'aqiqa de (prénom de l'enfant).",
        source:
          "Al-Bayhaqi, As-Sunan al-Koubra, d'après Aïcha ; le 7e jour, on sacrifie, on donne le prénom et on rase la tête : Abou Daoud 2838, At-Tirmidhi 1522",
      },
    ],
  },
  {
    id: 'prophete-moussa',
    title: 'Invocations du prophète Moussa (Moïse)',
    duas: [
      {
        id: 'moussa-poitrine',
        title: 'Pour faciliter une tâche et bien s\'exprimer',
        arabic: 'رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي ۝ وَاحْلُلْ عُقْدَةً مِنْ لِسَانِي ۝ يَفْقَهُوا قَوْلِي',
        phonetic: "Rabbish-rah li sadri, wa yassir li amri, wahlul 'uqdatan min lisani, yafqahu qawli.",
        french:
          "Seigneur, ouvre-moi ma poitrine, facilite-moi ma tâche et dénoue le nœud de ma langue, afin qu'ils comprennent mes paroles. (traduction du sens)",
        source: 'Coran 20:25-28 (avant d\'aller vers Pharaon)',
      },
      {
        id: 'moussa-faqir',
        title: 'Dans le besoin',
        arabic: 'رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ',
        phonetic: "Rabbi inni lima anzalta ilayya min khayrin faqir.",
        french: "Seigneur, j'ai grand besoin du bien que Tu feras descendre vers moi. (traduction du sens)",
        source: 'Coran 28:24 (seul et sans ressources, à Madyan)',
      },
      {
        id: 'moussa-pardon',
        title: 'Pour demander pardon après une faute',
        arabic: 'رَبِّ إِنِّي ظَلَمْتُ نَفْسِي فَاغْفِرْ لِي',
        phonetic: "Rabbi inni zalamtu nafsi faghfir li.",
        french: "Seigneur, je me suis fait du tort à moi-même : pardonne-moi. (traduction du sens)",
        source: 'Coran 28:16 (Allah lui pardonna aussitôt : « Il est le Pardonneur, le Miséricordieux »)',
      },
    ],
  },
  {
    id: 'prophete-younous',
    title: 'Invocation du prophète Younous (Jonas)',
    duas: [
      {
        id: 'younous-detresse',
        title: 'Dans la détresse (dans le ventre du poisson)',
        arabic: 'لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ',
        phonetic: "La ilaha illa anta, subhanaka, inni kuntu minaz-zalimin.",
        french: "Il n'y a de divinité que Toi. Gloire à Toi ! J'ai été parmi les injustes. (traduction du sens)",
        source: 'Coran 21:87 ; At-Tirmidhi 3505',
        reward: {
          text: "Aucun musulman n'invoque ainsi pour quoi que ce soit sans qu'Allah lui réponde.",
          source: 'at-Tirmidhi 3505 (authentifié par al-Albani)',
        },
      },
    ],
  },
  {
    id: 'prophete-ibrahim',
    title: 'Invocations du prophète Ibrahim (Abraham)',
    duas: [
      {
        id: 'ibrahim-priere',
        title: 'Pour accomplir la prière, soi et sa descendance',
        arabic: 'رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِنْ ذُرِّيَّتِي ۚ رَبَّنَا وَتَقَبَّلْ دُعَاءِ',
        phonetic: "Rabbij-'alni muqimas-salati wa min dhurriyyati, Rabbana wa taqabbal du'a'.",
        french:
          "Seigneur, fais que j'accomplisse assidûment la prière, ainsi qu'une partie de ma descendance. Notre Seigneur, exauce ma prière. (traduction du sens)",
        source: 'Coran 14:40',
      },
      {
        id: 'ibrahim-parents',
        title: 'Pardon pour soi, ses parents et les croyants',
        arabic: 'رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ',
        phonetic: "Rabbanagh-fir li wa liwalidayya wa lil-mu'minina yawma yaqumul-hisab.",
        french:
          "Notre Seigneur, pardonne-moi, ainsi qu'à mes parents et aux croyants, le jour où se dressera le compte. (traduction du sens)",
        source: 'Coran 14:41',
      },
      {
        id: 'ibrahim-acceptation',
        title: 'Pour que ses œuvres soient acceptées',
        arabic: 'رَبَّنَا تَقَبَّلْ مِنَّا ۖ إِنَّكَ أَنْتَ السَّمِيعُ الْعَلِيمُ',
        phonetic: "Rabbana taqabbal minna, innaka antas-Sami'ul-'Alim.",
        french: "Notre Seigneur, accepte ceci de notre part : c'est Toi l'Audient, l'Omniscient. (traduction du sens)",
        source: 'Coran 2:127 (en élevant les fondations de la Kaaba avec Ismaïl)',
      },
      {
        id: 'ibrahim-sagesse',
        title: 'Sagesse et compagnie des vertueux',
        arabic: 'رَبِّ هَبْ لِي حُكْمًا وَأَلْحِقْنِي بِالصَّالِحِينَ',
        phonetic: "Rabbi hab li hukman wa alhiqni bis-salihin.",
        french: "Seigneur, accorde-moi sagesse et fais-moi rejoindre les vertueux. (traduction du sens)",
        source: 'Coran 26:83',
      },
      {
        id: 'ibrahim-feu',
        title: 'Face au danger (jeté dans le feu)',
        arabic: 'حَسْبِيَ اللَّهُ وَنِعْمَ الْوَكِيلُ',
        phonetic: "Hasbiyallahu wa ni'mal-wakil.",
        french: "Allah me suffit, et quel excellent garant ! (Ses dernières paroles quand il fut jeté dans le feu)",
        source: 'Al-Boukhari 4564',
      },
    ],
  },
];

export const CITADELLE_COUNT = CITADELLE.reduce((n, c) => n + c.duas.length, 0);

/** Simplifie un texte pour la recherche : sans accents, voyelles arabes, apostrophes ni tirets. */
export function foldForSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ًͯ-ٰٟـ]/g, '') // accents latins, voyelles arabes, tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .replace(/['’`\-\s]+/g, ' ')
    .trim();
}

/**
 * Filtre la Citadelle : garde les invocations dont le titre, le texte (arabe, phonétique,
 * français), la source ou la catégorie contient tous les mots recherchés. Catégories vides retirées.
 */
export function searchCitadelle(query: string, categories: CitadelleCategory[] = CITADELLE): CitadelleCategory[] {
  const words = foldForSearch(query).split(' ').filter(Boolean);
  if (!words.length) return categories;
  return categories
    .map((cat) => ({
      ...cat,
      duas: cat.duas.filter((d) => {
        const haystack = foldForSearch(`${cat.title} ${d.title} ${d.arabic} ${d.phonetic} ${d.french} ${d.source}`);
        return words.every((w) => haystack.includes(w));
      }),
    }))
    .filter((cat) => cat.duas.length > 0);
}
