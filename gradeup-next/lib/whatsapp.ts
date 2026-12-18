export const WHATSAPP_NUMBER = "923150969375";

// Same message format as the live site: "...free trial class. (Header)" / "(Page: /o-level)"
export const whatsappHref = (where: string, text = "Hi GradeUp, I'd like to know more about a free trial class.") =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`${text} (${where})`)}`;
