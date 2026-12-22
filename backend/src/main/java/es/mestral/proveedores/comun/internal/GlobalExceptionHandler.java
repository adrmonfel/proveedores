package es.mestral.proveedores.comun.internal;

import java.net.URI;
import java.util.List;
import java.util.stream.Stream;

import org.springframework.context.MessageSourceResolvable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.validation.ObjectError;
import org.springframework.validation.method.ParameterErrors;
import org.springframework.validation.method.ParameterValidationResult;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import es.mestral.proveedores.comun.BusinessException;
import es.mestral.proveedores.comun.ConflictoDependenciasException;
import es.mestral.proveedores.comun.ConflictoUnicidadException;
import es.mestral.proveedores.comun.ResourceNotFoundException;

/** El único sitio donde las excepciones se convierten en respuestas de error, siempre con ProblemDetail. */
@RestControllerAdvice
class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

	@ExceptionHandler
	ResponseEntity<Object> handleResourceNotFound(ResourceNotFoundException ex, WebRequest request) {
		ProblemDetail problema = crearProblema(HttpStatus.NOT_FOUND, "No encontrado", ex.getMessage());
		return handleExceptionInternal(ex, problema, new HttpHeaders(), HttpStatus.NOT_FOUND, request);
	}

	@ExceptionHandler
	ResponseEntity<Object> handleBusiness(BusinessException ex, WebRequest request) {
		ProblemDetail problema = crearProblema(HttpStatus.UNPROCESSABLE_CONTENT, "Operación no permitida",
				ex.getMessage());
		return handleExceptionInternal(ex, problema, new HttpHeaders(), HttpStatus.UNPROCESSABLE_CONTENT, request);
	}

	@ExceptionHandler
	ResponseEntity<Object> handleConflictoUnicidad(ConflictoUnicidadException ex, WebRequest request) {
		ProblemDetail problema = crearProblema(HttpStatus.CONFLICT, "Conflicto", ex.getMessage());
		problema.setProperty("tipo", "unicidad");
		problema.setProperty("campo", ex.getCampo());
		return handleExceptionInternal(ex, problema, new HttpHeaders(), HttpStatus.CONFLICT, request);
	}

	@ExceptionHandler
	ResponseEntity<Object> handleConflictoDependencias(ConflictoDependenciasException ex, WebRequest request) {
		ProblemDetail problema = crearProblema(HttpStatus.CONFLICT, "Conflicto", ex.getMessage());
		problema.setProperty("tipo", "dependencias");
		problema.setProperty("dependiente", ex.getDependiente());
		problema.setProperty("cantidad", ex.getCantidad());
		return handleExceptionInternal(ex, problema, new HttpHeaders(), HttpStatus.CONFLICT, request);
	}

	@Override
	protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		List<String> errores = ex.getAllErrors().stream().map(GlobalExceptionHandler::describir).toList();
		return responderPeticionNoValida(ex, errores, headers, status, request);
	}

	@Override
	protected ResponseEntity<Object> handleHandlerMethodValidationException(HandlerMethodValidationException ex,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		// Lo que ha fallado es lo que devuelve el controller, no la petición: es un 500, y Spring no lo escribe
		// en el log. No pasa si el controller devuelve un ResponseEntity, porque su contenido no se valida.
		if (ex.isForReturnValue()) {
			logger.error("La respuesta de " + ex.getMethod() + " no cumple el contrato: " + ex.getAllErrors(), ex);
			return super.handleHandlerMethodValidationException(ex, headers, status, request);
		}
		List<String> errores = ex.getParameterValidationResults().stream()
				.flatMap(GlobalExceptionHandler::describir)
				.toList();
		return responderPeticionNoValida(ex, errores, headers, status, request);
	}

	/** Por aquí pasan todas las respuestas de error, también las que crea Spring, que no rellena `instance`. */
	@Override
	protected ResponseEntity<Object> createResponseEntity(Object body, HttpHeaders headers, HttpStatusCode status,
			WebRequest request) {
		if (body instanceof ProblemDetail problema && request instanceof ServletWebRequest peticion) {
			problema.setInstance(URI.create(peticion.getRequest().getRequestURI()));
		}
		return super.createResponseEntity(body, headers, status, request);
	}

	private ResponseEntity<Object> responderPeticionNoValida(Exception ex, List<String> errores, HttpHeaders headers,
			HttpStatusCode status, WebRequest request) {
		ProblemDetail problema = crearProblema(status, "Petición no válida", null);
		problema.setProperty("errors", errores);
		return handleExceptionInternal(ex, problema, headers, status, request);
	}

	private static ProblemDetail crearProblema(HttpStatusCode status, String titulo, String detalle) {
		ProblemDetail problema = ProblemDetail.forStatusAndDetail(status, detalle);
		problema.setTitle(titulo);
		return problema;
	}

	/** Un parámetro suelto falla con su nombre; un objeto, como el cuerpo, con el de cada uno de sus campos. */
	private static Stream<String> describir(ParameterValidationResult resultado) {
		if (resultado instanceof ParameterErrors errores) {
			return errores.getAllErrors().stream().map(GlobalExceptionHandler::describir);
		}
		String parametro = resultado.getMethodParameter().getParameterName();
		return resultado.getResolvableErrors().stream()
				.map(MessageSourceResolvable::getDefaultMessage)
				.map(mensaje -> parametro + ": " + mensaje);
	}

	private static String describir(ObjectError error) {
		String campo = error instanceof FieldError deCampo ? deCampo.getField() : error.getObjectName();
		return campo + ": " + error.getDefaultMessage();
	}

}
