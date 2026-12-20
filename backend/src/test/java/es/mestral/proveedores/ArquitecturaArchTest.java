package es.mestral.proveedores;

import static com.tngtech.archunit.base.DescribedPredicate.equalTo;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.resideInAPackage;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.resideInAnyPackage;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.simpleNameEndingWith;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noMethods;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.ControllerAdvice;

import com.tngtech.archunit.core.importer.ImportOption.DoNotIncludeTests;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

import jakarta.persistence.EntityManager;

/**
 * Las capas de dentro de cada módulo. Las reglas valen para todos los módulos, también los que aún no existen: los
 * paquetes empiezan por `..`. Los límites entre módulos los vigila `ModulosTest`.
 *
 * Una regla que no encuentra ninguna clase que mirar falla: es el comportamiento de ArchUnit y no se desactiva.
 */
@AnalyzeClasses(packagesOf = ProveedoresApplication.class, importOptions = DoNotIncludeTests.class)
class ArquitecturaArchTest {

	private static final String CONTROLLER = "..internal.controller..";
	private static final String APPLICATION = "..internal.application..";
	private static final String USE_CASE = "..internal.application.usecase..";
	private static final String DOMAIN = "..domain..";
	private static final String DOMAIN_MODEL = "..internal.domain.model..";
	private static final String DOMAIN_REPOSITORY = "..internal.domain.repository..";
	private static final String DOMAIN_SERVICE = "..internal.domain.service..";
	private static final String PERSISTENCE = "..internal.persistence..";
	private static final String DAO = "..internal.persistence.dao..";

	// Dominio

	@ArchTest
	static final ArchRule dominioSinJakartaNiHibernate = noClasses().that().resideInAPackage(DOMAIN)
			.should().dependOnClassesThat().resideInAnyPackage("jakarta..", "org.hibernate..")
			.as("El dominio no depende de jakarta ni de org.hibernate, porque sus reglas tienen que cumplirse "
					+ "venga el dato de donde venga, sin validación ni persistencia de un framework");

	@ArchTest
	static final ArchRule dominioSinOtrasCapas = noClasses().that().resideInAPackage(DOMAIN)
			.should().dependOnClassesThat().resideInAnyPackage(APPLICATION, CONTROLLER, PERSISTENCE)
			.as("El dominio no depende de application, controller ni persistence, porque son esas capas las que "
					+ "dependen de él: cambiar la API o la base de datos no puede obligar a cambiar el negocio");

	@ArchTest
	static final ArchRule modeloSinSetters = noMethods().that().areDeclaredInClassesThat()
			.resideInAPackage(DOMAIN_MODEL)
			.should().haveNameMatching("set\\p{Lu}.*")
			.as("Las clases de domain.model no tienen setters, porque un objeto que ya se ha validado al crearlo "
					+ "no puede quedar mal después");

	// Cadena de una petición: Controller → UseCase → Service → Repository → Dao

	@ArchTest
	static final ArchRule controllersSoloConCasosDeUso = noClasses().that().resideInAPackage(CONTROLLER)
			.should().dependOnClassesThat(resideInAnyPackage(DOMAIN_SERVICE, DOMAIN_REPOSITORY, PERSISTENCE)
					.or(simpleNameEndingWith("Module"))
					.or(simpleNameEndingWith("ModuleImpl")))
			.as("Los controllers solo llaman a casos de uso, no a servicios, repositorios, persistencia ni a la API "
					+ "pública de un módulo, porque cada petición HTTP es un caso de uso y el controller solo traduce");

	@ArchTest
	static final ArchRule controllersConSuInterfazApi = classes().that().areMetaAnnotatedWith(Controller.class)
			.or().haveSimpleNameEndingWith("Controller")
			.should().implement(simpleNameEndingWith("Api"))
			.as("Cada controller implementa una interfaz …Api, porque las genera el contrato openapi.yaml y un "
					+ "endpoint que no esté en él no lo conocen ni el frontend ni los tests");

	@ArchTest
	static final ArchRule casosDeUsoSinRepositoriosNiPersistencia = noClasses().that().resideInAPackage(USE_CASE)
			.should().dependOnClassesThat().resideInAnyPackage(DOMAIN_REPOSITORY, PERSISTENCE)
			.as("Los casos de uso solo usan servicios, no repositorios ni nada de persistence, porque las reglas y "
					+ "la transacción están en el servicio y se las saltarían");

	@ArchTest
	static final ArchRule casosDeUsoSinOtrosCasosDeUso = noClasses().that().haveSimpleNameEndingWith("UseCase")
			.should().dependOnClassesThat().haveSimpleNameEndingWith("UseCase")
			.as("Los casos de uso no se llaman entre ellos, porque cambiar uno cambiaría otro sin querer: lo que "
					+ "comparten va en un servicio");

	@ArchTest
	static final ArchRule serviciosSinDaoNiEntidades = noClasses().that().resideInAPackage(DOMAIN_SERVICE)
			.should().dependOnClassesThat().resideInAPackage(DAO)
			.as("Los servicios usan repositorios, no DAO ni entidades JPA, porque el repositorio es el que convierte "
					+ "las entidades en el modelo y deja la base de datos fuera del negocio");

	// Cadena entre módulos: Module → ModuleImpl → Service

	@ArchTest
	static final ArchRule moduleImplSinCasosDeUso = noClasses().that().haveSimpleNameEndingWith("ModuleImpl")
			.should().dependOnClassesThat(resideInAPackage(USE_CASE).or(simpleNameEndingWith("UseCase")))
			.as("Los …ModuleImpl no llaman a casos de uso, sino a servicios, porque un caso de uso es de una petición "
					+ "HTTP y cambiarlo para una pantalla rompería a los otros módulos");

	// Persistencia

	@ArchTest
	static final ArchRule entityManagerSoloEnLosDaoImpl = noClasses().that().haveSimpleNameNotEndingWith("DaoImpl")
			.should().dependOnClassesThat().areAssignableTo(EntityManager.class)
			.as("Solo los …DaoImpl usan EntityManager, porque así todas las consultas están en un mismo sitio");

	@ArchTest
	static final ArchRule sinSpringData = noClasses()
			.should().dependOnClassesThat().resideInAPackage("org.springframework.data..")
			.as("Nada depende de org.springframework.data, porque la persistencia se hace con DAO y EntityManager, "
					+ "no con JpaRepository");

	// Nombres y paquetes: las reglas de arriba buscan por paquete, y una clase fuera del suyo se las saltaría

	@ArchTest
	static final ArchRule sufijoController = sufijoEnSuPaquete("Controller", "..internal.controller");

	@ArchTest
	static final ArchRule sufijoUseCase = sufijoEnSuPaquete("UseCase", "..internal.application.usecase");

	@ArchTest
	static final ArchRule sufijoService = sufijoEnSuPaquete("Service", "..internal.domain.service");

	@ArchTest
	static final ArchRule sufijoServiceImpl = sufijoEnSuPaquete("ServiceImpl", "..internal.domain.service.impl");

	@ArchTest
	static final ArchRule sufijoRepository = sufijoEnSuPaquete("Repository", "..internal.domain.repository");

	@ArchTest
	static final ArchRule sufijoRepositoryImpl = sufijoEnSuPaquete("RepositoryImpl",
			"..internal.persistence.repository.impl");

	@ArchTest
	static final ArchRule sufijoDao = sufijoEnSuPaquete("Dao", "..internal.persistence.dao");

	@ArchTest
	static final ArchRule sufijoDaoImpl = sufijoEnSuPaquete("DaoImpl", "..internal.persistence.dao.impl");

	@ArchTest
	static final ArchRule sufijoEntity = sufijoEnSuPaquete("Entity", "..internal.persistence.dao.entity");

	@ArchTest
	static final ArchRule sufijoEntityMapper = sufijoEnSuPaquete("EntityMapper",
			"..internal.persistence.repository.mapper");

	// Errores

	@ArchTest
	static final ArchRule unSoloRestControllerAdvice = classes().that().areMetaAnnotatedWith(ControllerAdvice.class)
			.should().containNumberOfElements(equalTo(1))
			.as("Solo hay un @RestControllerAdvice, porque la API tiene un único formato de error y con dos no se "
					+ "sabría cuál responde");

	private static ArchRule sufijoEnSuPaquete(String sufijo, String paquete) {
		return classes().that().haveSimpleNameEndingWith(sufijo)
				.should().resideInAPackage(paquete)
				.as("Las clases …%s están en %s, porque las reglas de las capas miran el paquete y una clase fuera "
						.formatted(sufijo, paquete) + "del suyo se las saltaría");
	}

}
