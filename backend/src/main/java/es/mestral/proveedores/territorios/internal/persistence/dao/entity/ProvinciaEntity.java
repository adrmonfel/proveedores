package es.mestral.proveedores.territorios.internal.persistence.dao.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "provincia")
public class ProvinciaEntity {

	@Id
	@Column(length = 2)
	private String codigo;

	@Column(nullable = false, length = 100)
	private String nombre;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "comunidad_autonoma_codigo", nullable = false)
	private ComunidadEntity comunidad;

	/** Lo exige JPA. */
	protected ProvinciaEntity() {
	}

	public ProvinciaEntity(String codigo, String nombre, ComunidadEntity comunidad) {
		this.codigo = codigo;
		this.nombre = nombre;
		this.comunidad = comunidad;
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

	public ComunidadEntity getComunidad() {
		return comunidad;
	}

	public void setComunidad(ComunidadEntity comunidad) {
		this.comunidad = comunidad;
	}

}
