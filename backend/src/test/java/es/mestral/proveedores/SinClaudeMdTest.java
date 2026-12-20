package es.mestral.proveedores;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.FileVisitResult;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.SimpleFileVisitor;
import java.nio.file.attribute.BasicFileAttributes;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

class SinClaudeMdTest {

	private static final Set<String> CARPETAS_EXCLUIDAS = Set.of(".git", "node_modules", "target", "tmp");

	@Test
	void noHayNingunClaudeMdEnElRepositorio() throws IOException {
		Path raiz = raizDelRepositorio();
		List<Path> ficheros = ficherosDe(raiz);

		// Si la búsqueda no pasa por la raíz, no encontrar ningún CLAUDE.md no significa nada.
		assertThat(ficheros).contains(raiz.resolve("AGENTS.md"));
		assertThat(ficheros)
				.filteredOn(fichero -> fichero.getFileName().toString().equalsIgnoreCase("CLAUDE.md"))
				.as("Ficheros CLAUDE.md en %s", raiz)
				.isEmpty();
	}

	/** En la carpeta principal `.git` es una carpeta; en un worktree, un fichero. */
	private static Path raizDelRepositorio() {
		Path inicio = Path.of("").toAbsolutePath();
		for (Path carpeta = inicio; carpeta != null; carpeta = carpeta.getParent()) {
			if (Files.exists(carpeta.resolve(".git"))) {
				return carpeta;
			}
		}
		throw new IllegalStateException("No se encuentra la raíz del repositorio desde " + inicio);
	}

	private static List<Path> ficherosDe(Path raiz) throws IOException {
		List<Path> ficheros = new ArrayList<>();
		Files.walkFileTree(raiz, new SimpleFileVisitor<>() {

			@Override
			public FileVisitResult preVisitDirectory(Path carpeta, BasicFileAttributes atributos) {
				// La raíz no se excluye aunque se llame como una de estas carpetas.
				boolean excluida = !carpeta.equals(raiz)
						&& CARPETAS_EXCLUIDAS.contains(carpeta.getFileName().toString());
				return excluida ? FileVisitResult.SKIP_SUBTREE : FileVisitResult.CONTINUE;
			}

			@Override
			public FileVisitResult visitFile(Path fichero, BasicFileAttributes atributos) {
				ficheros.add(fichero);
				return FileVisitResult.CONTINUE;
			}

		});
		return ficheros;
	}

}
