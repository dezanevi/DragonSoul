// Dropy monster v receptech (úkol „Dropy monster“, schváleno 29. 11. 2026 – záložka „Dropy
// v receptech“ v zadání práce). Recept dostane navíc 1 drop z oblasti podle své úrovně:
// vzácný drop monstra (2. drop, 35 %) ×1, běžný (70 %) ×2. Beze změny: měděná řada kovářství,
// meziprodukty, recepty do úrovně 4, recepty pro úkoly a recepty, které už drop nebo maso mají.
// Klíč = „profese:id receptu“ (id se mezi profesemi opakují), hodnota = [id dropu, kusů].
export const RECIPE_DROPS = {
  'smithing:A02': ['mat_vlci_tesak', 1], 'smithing:D02': ['mat_lesni_drap', 1], 'smithing:BS06': ['mat_jeskynni_drap', 1],
  'smithing:A03': ['mat_vetrny_drap', 1], 'smithing:BS07': ['mat_rysi_drap', 1], 'smithing:BS08': ['mat_goblini_zelezny_ulomek', 1],
  'smithing:A04': ['mat_zcizena_kovova_soucastka', 1], 'smithing:BS09': ['mat_vlci_tesak', 1], 'smithing:BS11': ['mat_lesni_drap', 1],
  'smithing:C04': ['mat_jeskynni_drap', 1], 'smithing:BS10': ['mat_vetrny_drap', 1], 'smithing:BS12': ['mat_divoka_kuze', 1],
  'smithing:BS13': ['mat_rysi_drap', 1], 'smithing:BS14': ['mat_goblini_zelezny_ulomek', 1], 'smithing:BS15': ['mat_zcizena_kovova_soucastka', 1],
  'smithing:D03': ['mat_vlci_tesak', 1], 'smithing:C06': ['mat_lesni_drap', 1], 'smithing:A08': ['mat_ropuchova_kuze', 1],
  'smithing:C07': ['mat_rysi_drap', 1], 'smithing:BS16': ['mat_ropuchova_kuze', 1], 'smithing:BS17': ['mat_trnity_paroh', 2],
  'smithing:BS18': ['mat_korenove_vlakno', 1], 'smithing:A09': ['mat_lesni_drap', 1], 'smithing:BS19': ['mat_rysi_drap', 1],
  'smithing:BS20': ['mat_ropuchova_kuze', 1], 'smithing:C08': ['mat_trnity_paroh', 2], 'smithing:A10': ['mat_zulova_kost', 1],
  'smithing:C13': ['mat_zulova_kost', 1], 'smithing:C09': ['mat_runa_ze_stareho_jadra', 1], 'smithing:BS21': ['mat_obri_drap', 1],
  'smithing:D07': ['mat_drap_vetrneho_lovce', 1], 'smithing:BS22': ['mat_ryty_ulomek_hadanky', 1], 'smithing:C11': ['mat_obri_drap', 1],
  'smithing:BS23': ['mat_drap_vetrneho_lovce', 1], 'smithing:BS24': ['mat_ryty_ulomek_hadanky', 1], 'smithing:BS25': ['mat_zulova_kost', 1],
  'smithing:A15': ['mat_krystal_namrazy', 1], 'smithing:C12': ['mat_zulova_kost', 1], 'smithing:C15': ['mat_hadi_tesak', 1],
  'smithing:A16': ['mat_koralova_zbranova_ozdoba', 1], 'smithing:BS26': ['mat_prilivovy_kamen', 1], 'smithing:BS27': ['mat_prilivove_jadro', 1],
  'smithing:BS28': ['mat_hadi_tesak', 1], 'smithing:BS29': ['mat_hlasovy_krystal', 1], 'smithing:BS30': ['mat_dravci_spar', 1],
  'smithing:D09': ['mat_tvrde_kopyto', 1], 'smithing:D10': ['mat_hlasovy_krystal', 1], 'smithing:BS31': ['mat_dravci_spar', 1],
  'smithing:A18': ['mat_pegasi_zine', 1], 'smithing:BS32': ['mat_vetrny_krystal', 1], 'smithing:D11': ['mat_tvrde_kopyto', 1],
  'smithing:BS33': ['mat_hlasovy_krystal', 1], 'smithing:BS34': ['mat_dravci_spar', 1], 'smithing:BS35': ['mat_pegasi_zine', 1],
  'smithing:C17': ['mat_kristalove_jadro', 1], 'smithing:D12': ['mat_tezke_kamenne_jadro', 1], 'smithing:E06': ['mat_kristalove_jadro', 1],
  'smithing:D13': ['mat_tezke_kamenne_jadro', 1], 'smithing:C22': ['mat_pekelne_zelezo', 1], 'smithing:A22': ['mat_pekelny_zarovy_kamen', 1],
  'smithing:BS36': ['mat_stare_hrbitovni_zelezo', 1], 'smithing:BS37': ['mat_hrbitovni_zelezo', 1], 'smithing:BS38': ['mat_jadro_propasti', 1],
  'smithing:BS39': ['mat_pekelne_zelezo', 1], 'smithing:BS40': ['mat_pekelny_zarovy_kamen', 1], 'smithing:BS41': ['mat_zarovy_tesak', 1],
  'smithing:A24': ['mat_smesna_supina', 1], 'smithing:BS42': ['mat_zarovy_tesak', 1], 'smithing:BS43': ['mat_smesna_supina', 1],
  'smithing:BS44': ['mat_zarovy_tesak', 1], 'smithing:BS45': ['mat_jedovaty_osten', 1], 'smithing:D15': ['mat_berani_kuze', 1],
  'smithing:A25': ['mat_smesna_supina', 1], 'smithing:BS46': ['mat_zarovy_tesak', 1], 'smithing:BS47': ['mat_jedovaty_osten', 1],
  'smithing:E16': ['mat_smesna_supina', 1], 'smithing:BS48': ['mat_berani_kuze', 1], 'smithing:C23': ['mat_zhavy_roh', 2],
  'smithing:BS49': ['mat_chimericky_roh', 2], 'smithing:BS50': ['mat_zarovy_tesak', 1], 'smithing:A26': ['mat_popelavy_letkovy_hrot', 1],
  'smithing:BS51': ['mat_jedovaty_osten', 1], 'smithing:BS52': ['mat_smesna_supina', 1], 'smithing:BS53': ['mat_berani_kuze', 1],
  'smithing:BS54': ['mat_zhavy_roh', 2], 'smithing:BS55': ['mat_chimericky_roh', 2],

  'crafting:D03': ['mat_korenove_vlakno', 1], 'crafting:F01': ['mat_divoka_kuze', 1], 'crafting:C03': ['mat_korenove_vlakno', 1],
  'crafting:F15': ['mat_divoka_kuze', 1], 'crafting:D04': ['mat_korenove_vlakno', 1], 'crafting:B04': ['mat_trnite_vlakno', 2],
  'crafting:F14': ['mat_divoka_kuze', 1], 'crafting:C04': ['mat_korenove_vlakno', 1], 'crafting:B06': ['mat_mechem_pokryta_kozesina', 2],
  'crafting:A06': ['mat_medvedi_kuze', 2], 'crafting:E02': ['mat_zephyrova_kozesina', 2], 'crafting:F06': ['mat_direwolfi_kozesina', 2],
  'crafting:A07': ['mat_ropuchova_kuze', 1], 'crafting:B07': ['mat_vetrna_kozesina', 2], 'crafting:D07': ['mat_kurova_supina', 2],
  'crafting:A08': ['mat_vestecky_pyl', 2], 'crafting:B08': ['mat_trnite_vlakno', 2], 'crafting:A09': ['mat_pavouci_hedvabi', 2],
  'crafting:B09': ['mat_ropuchova_kuze', 1], 'crafting:D08': ['mat_svitici_list', 1], 'crafting:A10': ['mat_jedovy_vacek', 1],
  'crafting:B10': ['mat_verdantska_esence', 1], 'crafting:B11': ['mat_bojovnikuv_kozeny_remen', 1], 'crafting:A11': ['mat_krystalicky_strep_pavouka', 1],
  'crafting:B12': ['mat_trolli_kost', 1], 'crafting:C14': ['mat_vetrny_krystal', 1], 'crafting:A19': ['mat_svitici_kridlo', 1],
  'crafting:A21': ['mat_popelavy_letkovy_hrot', 1], 'crafting:C19': ['mat_popelavy_letkovy_hrot', 1],

  'alchemy:L027': ['mat_kamenna_esence', 1], 'alchemy:L003': ['mat_podzemni_sliz', 1], 'alchemy:L028': ['mat_kamenna_esence', 1],
  'alchemy:L004': ['mat_verdantska_esence', 1], 'alchemy:L029': ['mat_jedovy_vacek', 1], 'alchemy:L092': ['mat_podzemni_sliz', 1],
  'alchemy:L030': ['mat_svitici_list', 1], 'alchemy:L005': ['mat_prastara_miza', 1], 'alchemy:L017': ['mat_prastare_semeno', 1],
  'alchemy:L066': ['mat_prastara_miza', 1], 'alchemy:L049': ['mat_prastare_semeno', 1], 'alchemy:L032': ['mat_verdantska_esence', 1],
  'alchemy:L007': ['mat_duchovni_esence', 1], 'alchemy:L008': ['mat_kamenici_zlaza', 1], 'alchemy:L071': ['mat_bazilisci_zlaza', 1],
  'alchemy:L072': ['mat_sovi_sklovite_oko', 1], 'alchemy:L098': ['mat_sovi_sklovite_oko', 1], 'alchemy:L037': ['mat_vodni_esence', 1],
  'alchemy:L010': ['mat_propastna_perla', 1], 'alchemy:L039': ['mat_svetelna_esence', 1], 'alchemy:L012': ['mat_jitrni_esence', 1],
  'alchemy:L022': ['mat_jitrni_esence', 1], 'alchemy:L041': ['mat_rozkladny_sliz', 1], 'alchemy:L086': ['mat_salamandri_zarova_zlaza', 1],
  'alchemy:L024': ['mat_salamandri_zarova_zlaza', 1], 'alchemy:L025': ['mat_uhlik_ziveho_plamene', 1],

  'cooking:V040': ['mat_svitici_list', 1], 'cooking:V015': ['mat_svitici_list', 1], 'cooking:V049': ['mat_svitici_list', 1],
  'cooking:V016': ['mat_svitici_list', 1], 'cooking:V078': ['mat_svitici_list', 1], 'cooking:V041': ['mat_svitici_list', 1],
  'cooking:V085': ['mat_svitici_list', 1], 'cooking:V017': ['mat_svitici_list', 1], 'cooking:V079': ['mat_svitici_list', 1],
  'cooking:V018': ['mat_svitici_list', 1], 'cooking:V086': ['mat_svitici_list', 1], 'cooking:V019': ['mat_prastare_semeno', 1],
  'cooking:V042': ['mat_prastara_miza', 1], 'cooking:V080': ['mat_prastare_semeno', 1], 'cooking:V020': ['mat_prastara_miza', 1],
  'cooking:V043': ['mat_suchadri_miza', 2], 'cooking:V021': ['mat_vytrusny_vacek', 2], 'cooking:V023': ['mat_zlaty_prach', 1],
  'cooking:V029': ['mat_bazilisci_zlaza', 1], 'cooking:V030': ['mat_zlaty_prach', 1], 'cooking:V031': ['mat_bazilisci_zlaza', 1],
  'cooking:V090': ['mat_zlaty_prach', 1], 'cooking:V091': ['mat_vybojova_zlaza', 1], 'cooking:V034': ['mat_vybojova_zlaza', 1],
  'cooking:V025': ['mat_vybojova_zlaza', 1], 'cooking:V026': ['mat_prisavka_krakena', 2], 'cooking:V035': ['mat_zivy_koral', 2],
  'cooking:V036': ['mat_bleskova_zlaza', 1], 'cooking:V037': ['mat_bleskova_zlaza', 1], 'cooking:V038': ['mat_hvezdny_prach', 1],
  'cooking:V063': ['mat_hvezdny_prach', 1], 'cooking:V084': ['mat_hvezdny_prach', 1], 'cooking:V097': ['mat_salamandri_zarova_zlaza', 1],
  'cooking:V096': ['mat_salamandri_zarova_zlaza', 1], 'cooking:V098': ['mat_salamandri_zarova_zlaza', 1], 'cooking:V101': ['mat_salamandri_zarova_zlaza', 1],
  'cooking:V102': ['mat_salamandri_zarova_zlaza', 1], 'cooking:V103': ['mat_salamandri_zarova_zlaza', 1], 'cooking:V104': ['mat_salamandri_zarova_zlaza', 1]
};

// Přidá dropy do ingrediencí receptů profese (volá se v datech profese po sestavení receptů).
export function applyRecipeDrops(profession, recipes) {
  for (const recipe of recipes) {
    const extra = RECIPE_DROPS[`${profession}:${recipe.id}`];
    if (!extra || !recipe.ingredients) continue;
    const [id, qty] = extra;
    recipe.ingredients[id] = (recipe.ingredients[id] ?? 0) + qty;
  }
  return recipes;
}
