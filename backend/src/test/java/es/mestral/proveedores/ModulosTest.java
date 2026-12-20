package es.mestral.proveedores;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;

/**
 * Cada módulo solo usa de otro lo que este publica (su `XModule` y sus DTO), solo si lo declara en
 * `allowedDependencies`, y no hay ciclos. Las capas de dentro de un módulo las vigila `ArquitecturaArchTest`.
 */
class ModulosTest {

	@Test
	void losModulosRespetanSusLimites() {
		ApplicationModules.of(ProveedoresApplication.class).verify();
	}

}
