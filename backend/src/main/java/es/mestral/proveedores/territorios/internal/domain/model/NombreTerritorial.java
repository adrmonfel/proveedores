package es.mestral.proveedores.territorios.internal.domain.model;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import es.mestral.proveedores.territorios.internal.domain.exception.InvalidNombreTerritorialException;

/** Conversión entre el nombre natural del dominio y la forma canónica del INE. */
public final class NombreTerritorial {
	private static final int LONGITUD_MAXIMA = 100;
	private static final List<String> PREFIJOS = List.of("La", "El", "Los", "Las", "la", "A", "L'", "O",
			"Les", "el", "l'", "Els", "Es", "As", "les", "els", "Sa", "Ses", "Os", "Illes",
			"Principado de", "Comunidad de", "Región de", "Comunidad Foral de");
	private static final Pattern TILDES = Pattern.compile("\\p{M}+");
	private static final Set<String> PREFIJOS_COMPARABLES = PREFIJOS.stream()
			.map(NombreTerritorial::comparable).collect(Collectors.toUnmodifiableSet());

	private NombreTerritorial() {
	}

	public static String aNatural(String nombreIne) {
		validar(nombreIne);
		String natural = Arrays.stream(nombreIne.split("/", -1))
				.map(NombreTerritorial::parteNatural).collect(Collectors.joining("/"));
		validar(natural);
		return natural;
	}

	/**
	 * La forma con la que se guarda y se compara. Una tilde puede llegar como un carácter aparte de su letra: se juntan,
	 * porque para MariaDB esa ñ sería una n y las búsquedas no encontrarían el nombre.
	 */
	public static String aIne(String nombreNatural) {
		String compuesto = nombreNatural == null ? null : Normalizer.normalize(nombreNatural, Normalizer.Form.NFC);
		validar(compuesto);
		String ine = Arrays.stream(compuesto.split("/", -1))
				.map(NombreTerritorial::parteIne).collect(Collectors.joining("/"));
		validar(ine);
		return ine;
	}

	private static String parteNatural(String parte) {
		int coma = parte.lastIndexOf(", ");
		if (coma <= 0) {
			return parte;
		}
		String prefijo = parte.substring(coma + 2);
		if (PREFIJOS_COMPARABLES.contains(comparable(prefijo))) {
			return inicio(prefijo) + parte.substring(0, coma);
		}
		return parte;
	}

	private static String parteIne(String parte) {
		// Os forma parte de este topónimo y no es un artículo desplazado por el INE.
		if (comparable(parte).equals("os de balaguer")) {
			return parte;
		}
		// Se reconocen también las variantes de mayúsculas y acentos de los prefijos, como en la
		// comparación española de nombres. Conservamos literalmente el prefijo escrito al invertirlo.
		for (int i = 1; i < parte.length(); i++) {
			boolean apostrofo = parte.charAt(i - 1) == '\'';
			if (apostrofo || parte.charAt(i) == ' ') {
				String prefijo = parte.substring(0, i);
				int resto = apostrofo ? i : i + 1;
				if (resto < parte.length() && PREFIJOS_COMPARABLES.contains(comparable(prefijo))) {
					return parte.substring(resto) + ", " + prefijo;
				}
			}
		}
		return parte;
	}

	private static String comparable(String texto) {
		String descompuesto = Normalizer.normalize(texto.toLowerCase(Locale.ROOT), Normalizer.Form.NFD);
		return TILDES.matcher(descompuesto.replace("n\u0303", "ñ")).replaceAll("");
	}

	private static String inicio(String prefijo) {
		return prefijo.endsWith("'") ? prefijo : prefijo + " ";
	}

	private static void validar(String nombre) {
		if (nombre == null || nombre.isBlank()) {
			throw new InvalidNombreTerritorialException("El nombre es obligatorio");
		}
		if (nombre.codePointCount(0, nombre.length()) > LONGITUD_MAXIMA) {
			throw new InvalidNombreTerritorialException("El nombre no puede superar los 100 caracteres");
		}
	}
}
