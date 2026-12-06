/** Une réponse proposée dans une discussion avec un PNJ. */
export interface DialogueChoice {
  id: string;
  label: string;
  /** Choix secondaire (« plus tard », « prendre congé »), affiché plus discret. */
  muted?: boolean;
}
