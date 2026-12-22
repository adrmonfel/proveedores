package es.mestral.proveedores.territorios.internal.persistence.dao.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "comunidad_autonoma")
public class ComunidadEntity {

	@Id
	@Column(length = 2)
	private String codigo;

	@Column(nullable = false, length = 100)
	private String nombre;

	/** Lo exige JPA. */
	protected ComunidadEntity() {
	}

	public ComunidadEntity(String codigo, String nombre) {
		this.codigo = codigo;
		this.nombre = nombre;
	}

	public String getCodigo() {
		return codigo;
	}

	public String getNombre() {
		return nombre;
	}

	public void setNombre(String nombre) {
		this.nombre = nombre;
	}

}
