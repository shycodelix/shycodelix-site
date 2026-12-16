import Penthouse from "../../components/penthouse/Penthouse";
import styles from "./penthouse.module.css";

export const metadata={
  title:"Kanda Skyhouse · Avante Open World",
  description:"Explore an original interactive penthouse with its own Room 07 studio, powered by Avante Engine.",
  alternates:{canonical:"/penthouse"},
};

export default function PenthousePage(){
  return <main id="content" data-skip-target tabIndex={-1} className={styles.page}><Penthouse /></main>;
}
